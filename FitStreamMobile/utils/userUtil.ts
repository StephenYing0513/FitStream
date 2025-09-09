import firestore from '@react-native-firebase/firestore';
import { UserModel } from '../models/UserModel';
import auth from '@react-native-firebase/auth';

/**
 * Fetches a user by ID from Firestore
 * @param userId The ID of the user to fetch
 * @returns Promise that resolves to a UserModel or null if not found
 */
export const fetchUserById = async (userId: string): Promise<UserModel | null> => {
  try {
    if (!userId) {
      console.warn('No userId provided to fetchUserById');
      return null;
    }

    const userDoc = await firestore()
      .collection('users')
      .doc(userId)
      .get();
    
    const userModel = UserModel.fromFirestore(userDoc);
    
    // If user is found and current user is logged in, check follow status
    if (userModel && auth().currentUser) {
      const currentUser = auth().currentUser;
      if (currentUser) {
        const currentUserId = currentUser.uid;
        // Query if current user follows this user
        const followDoc = await firestore()
          .collection('follows')
          .where('followerId', '==', currentUserId)
          .where('followingId', '==', userId)
          .limit(1)
          .get();
        
        userModel.isFollowedByCurrentUser = !followDoc.empty;
      }
    }
    
    return userModel;
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    return null;
  }
};

/**
 * Fetches a user by email from Firestore
 * @param email Email address of the user to find
 * @returns Promise that resolves to a UserModel or null if not found
 */
export const fetchUserByEmail = async (email: string): Promise<UserModel | null> => {
  try {
    if (!email) {
      console.warn('No email provided to fetchUserByEmail');
      return null;
    }

    const usersSnapshot = await firestore()
      .collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();
    
    if (usersSnapshot.empty) {
      return null;
    }

    const userDoc = usersSnapshot.docs[0];
    return UserModel.fromFirestore(userDoc);
  } catch (error) {
    console.error('Error fetching user by email:', error);
    return null;
  }
};

/**
 * Updates user information in Firestore
 * @param userId User ID to update
 * @param data Data to update in the user document
 * @returns Promise that resolves to true if update was successful
 */
export const updateUserInfo = async (
  userId: string, 
  data: Partial<Omit<UserModel, 'id' | 'createdAt'>>
): Promise<boolean> => {
  try {
    if (!userId) {
      console.warn('No userId provided to updateUserInfo');
      return false;
    }

    await firestore()
      .collection('users')
      .doc(userId)
      .update({
        ...data,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
    
    return true;
  } catch (error) {
    console.error('Error updating user info:', error);
    return false;
  }
};

/**
 * Follow a user
 * @param userIdToFollow ID of the user to follow
 * @returns Promise resolving to true if successful
 */
export const followUser = async (userIdToFollow: string): Promise<boolean> => {
  try {
    const currentUser = auth().currentUser;
    if (!currentUser || !userIdToFollow) {
      console.warn('No current user or target user ID provided');
      return false;
    }

    const currentUserId = currentUser.uid;
    
    // Ensure user cannot follow themselves
    if (currentUserId === userIdToFollow) {
      console.warn('Cannot follow yourself');
      return false;
    }
    
    // Create batch operation for consistency
    const batch = firestore().batch();
    
    // 1. Create new follow relationship record
    const followRef = firestore().collection('follows').doc();
    batch.set(followRef, {
      followerId: currentUserId,
      followingId: userIdToFollow,
      createdAt: firestore.FieldValue.serverTimestamp()
    });
    
    // 2. Update the followed user's follower count
    const followedUserRef = firestore().collection('users').doc(userIdToFollow);
    batch.update(followedUserRef, {
      followersCount: firestore.FieldValue.increment(1)
    });
    
    // 3. Update current user's following count
    const currentUserRef = firestore().collection('users').doc(currentUserId);
    batch.update(currentUserRef, {
      followingCount: firestore.FieldValue.increment(1)
    });
    
    // Commit batch operation
    await batch.commit();
    return true;
  } catch (error) {
    console.error('Error following user:', error);
    return false;
  }
};

/**
 * Unfollow a user
 * @param userIdToUnfollow ID of the user to unfollow
 * @returns Promise resolving to true if successful
 */
export const unfollowUser = async (userIdToUnfollow: string): Promise<boolean> => {
  try {
    const currentUser = auth().currentUser;
    if (!currentUser || !userIdToUnfollow) {
      console.warn('No current user or target user ID provided');
      return false;
    }
    
    const currentUserId = currentUser.uid;
    
    // Find the follow relationship record
    const followsQuery = await firestore()
      .collection('follows')
      .where('followerId', '==', currentUserId)
      .where('followingId', '==', userIdToUnfollow)
      .limit(1)
      .get();
    
    if (followsQuery.empty) {
      console.warn('Follow relationship not found');
      return false;
    }
    
    // Create batch operation for consistency
    const batch = firestore().batch();
    
    // 1. Delete follow relationship record
    const followDoc = followsQuery.docs[0];
    batch.delete(followDoc.ref);
    
    // 2. Update the followed user's follower count
    const followedUserRef = firestore().collection('users').doc(userIdToUnfollow);
    batch.update(followedUserRef, {
      followersCount: firestore.FieldValue.increment(-1)
    });
    
    // 3. Update current user's following count
    const currentUserRef = firestore().collection('users').doc(currentUserId);
    batch.update(currentUserRef, {
      followingCount: firestore.FieldValue.increment(-1)
    });
    
    // Commit batch operation
    await batch.commit();
    return true;
  } catch (error) {
    console.error('Error unfollowing user:', error);
    return false;
  }
};

/**
 * Get list of users that current user follows
 * @param limit Maximum number of users to return
 * @returns Promise resolving to array of followed users
 */
export const getFollowingList = async (limit: number = 20): Promise<UserModel[]> => {
  try {
    const currentUser = auth().currentUser;
    if (!currentUser) {
      console.warn('No current user');
      return [];
    }
    
    const currentUserId = currentUser.uid;
    
    // Query the users that current user follows
    const followsQuery = await firestore()
      .collection('follows')
      .where('followerId', '==', currentUserId)
      .limit(limit)
      .get();
    
    if (followsQuery.empty) {
      return [];
    }
    
    // Extract followed user IDs
    const followingIds = followsQuery.docs.map(doc => doc.data().followingId);
    
    // Get user details for all followed users
    const users: UserModel[] = [];
    for (const userId of followingIds) {
      const user = await fetchUserById(userId);
      if (user) {
        user.isFollowedByCurrentUser = true; // These are definitely followed users
        users.push(user);
      }
    }
    
    return users;
  } catch (error) {
    console.error('Error getting following list:', error);
    return [];
  }
};

/**
 * Get list of users who follow the specified user
 * @param userId ID of user to get followers for, defaults to current user
 * @param limit Maximum number of users to return
 * @returns Promise resolving to array of follower users
 */
export const getFollowersList = async (userId?: string, limit: number = 20): Promise<UserModel[]> => {
  try {
    const currentUser = auth().currentUser;
    if (!currentUser && !userId) {
      console.warn('No current user or target user ID provided');
      return [];
    }
    
    const targetUserId = userId || currentUser!.uid;
    
    // Query users who follow the target user
    const followsQuery = await firestore()
      .collection('follows')
      .where('followingId', '==', targetUserId)
      .limit(limit)
      .get();
    
    if (followsQuery.empty) {
      return [];
    }
    
    // Extract follower user IDs
    const followerIds = followsQuery.docs.map(doc => doc.data().followerId);
    
    // Get user details for all follower users
    const users: UserModel[] = [];
    for (const followerId of followerIds) {
      const user = await fetchUserById(followerId);
      if (user) {
        users.push(user);
      }
    }
    
    return users;
  } catch (error) {
    console.error('Error getting followers list:', error);
    return [];
  }
}; 
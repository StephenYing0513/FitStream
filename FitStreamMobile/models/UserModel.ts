import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

export interface IUserModel {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  followersCount?: number; // Number of followers
  followingCount?: number; // Number of users following
  isFollowedByCurrentUser?: boolean; // Whether the current user follows this user
}

export class UserModel implements IUserModel {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  followersCount: number;
  followingCount: number;
  isFollowedByCurrentUser: boolean;

  constructor(id: string, data: {
    name: string;
    email: string;
    createdAt: FirebaseFirestoreTypes.Timestamp | Date;
    followersCount?: number;
    followingCount?: number;
    isFollowedByCurrentUser?: boolean;
  }) {
    this.id = id;
    this.name = data.name || '';
    this.email = data.email || '';
    
    // Handle Firestore timestamp or Date
    if (data.createdAt instanceof Date) {
      this.createdAt = data.createdAt;
    } else if (data.createdAt) {
      // Convert Firestore timestamp to Date
      this.createdAt = data.createdAt.toDate();
    } else {
      this.createdAt = new Date();
    }

    // Initialize follow-related fields
    this.followersCount = data.followersCount || 0;
    this.followingCount = data.followingCount || 0;
    this.isFollowedByCurrentUser = data.isFollowedByCurrentUser || false;
  }

  /**
   * Factory method to create a UserModel from a Firestore document
   */
  static fromFirestore(doc: FirebaseFirestoreTypes.DocumentSnapshot): UserModel | null {
    if (!doc.exists) return null;
    
    const data = doc.data();
    if (!data) return null;
    
    return new UserModel(doc.id, {
      name: data.name || '',
      email: data.email || '',
      createdAt: data.createdAt || new Date(),
      followersCount: data.followersCount || 0,
      followingCount: data.followingCount || 0,
      isFollowedByCurrentUser: false, // Default to false, need to check separately
    });
  }
} 
import firestore from '@react-native-firebase/firestore';
import { nanoid } from 'nanoid';
import AuthService, { USE_MOCK_AUTH } from './AuthService';

// User role type
export type UserRole = 'trainee' | 'coach';

// User profile interface
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  bio?: string;
  photoURL?: string;
  specialties?: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Mock user profiles for development
const MOCK_PROFILES: UserProfile[] = [
  {
    id: 'mock-user-1',
    name: 'Test User',
    email: 'user@example.com',
    role: 'trainee',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'mock-user-2',
    name: 'Trainer Account',
    email: 'trainer@example.com',
    role: 'coach',
    bio: 'Experienced fitness instructor specializing in HIIT and strength training.',
    specialties: ['HIIT', 'Strength', 'Cardio'],
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

/**
 * Service to manage user profiles and roles
 */
class UserProfileService {
  /**
   * Get the current user's profile
   */
  async getCurrentUserProfile(): Promise<UserProfile | null> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      return null;
    }
    
    return this.getUserProfile(currentUser.uid);
  }
  
  /**
   * Get a user profile by ID
   */
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    if (USE_MOCK_AUTH) {
      const profile = MOCK_PROFILES.find(p => p.id === userId);
      return profile || null;
    } else {
      try {
        const doc = await firestore()
          .collection('user_profiles')
          .doc(userId)
          .get();
        
        if (!doc.exists) {
          return null;
        }
        
        const data = doc.data();
        if (!data) {
          return null;
        }
        
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as UserProfile;
      } catch (error) {
        console.error('Error fetching user profile:', error);
        return null;
      }
    }
  }
  
  /**
   * Create or update a user profile
   */
  async updateUserProfile(profile: Partial<UserProfile>): Promise<UserProfile> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to update your profile');
    }
    
    const userId = currentUser.uid;
    const now = new Date();
    
    // Get existing profile or create new one
    const existingProfile = await this.getUserProfile(userId);
    
    const updatedProfile: UserProfile = {
      id: userId,
      name: currentUser.displayName || 'Anonymous User',
      email: currentUser.email || '',
      role: 'trainee', // Default role
      createdAt: existingProfile?.createdAt || now,
      updatedAt: now,
      ...existingProfile,
      ...profile
    };
    
    if (USE_MOCK_AUTH) {
      const index = MOCK_PROFILES.findIndex(p => p.id === userId);
      if (index >= 0) {
        MOCK_PROFILES[index] = updatedProfile;
      } else {
        MOCK_PROFILES.push(updatedProfile);
      }
    } else {
      // Sanitize data for Firestore: handle empty arrays and undefined values
      const profileData: any = {
        name: updatedProfile.name,
        email: updatedProfile.email,
        role: updatedProfile.role,
        createdAt: firestore.Timestamp.fromDate(updatedProfile.createdAt),
        updatedAt: firestore.Timestamp.fromDate(updatedProfile.updatedAt)
      };
      
      // Only include bio if it exists and is not empty
      if (updatedProfile.bio && updatedProfile.bio.trim() !== '') {
        profileData.bio = updatedProfile.bio;
      } else if (profile.hasOwnProperty('bio')) {
        // If bio is explicitly set to null/undefined/empty in the update, remove it
        profileData.bio = null;
      }
      
      // Only include photoURL if it exists
      if (updatedProfile.photoURL) {
        profileData.photoURL = updatedProfile.photoURL;
      } else if (profile.hasOwnProperty('photoURL')) {
        profileData.photoURL = null;
      }
      
      // Only include specialties if it exists and is a non-empty array
      if (updatedProfile.specialties && Array.isArray(updatedProfile.specialties) && updatedProfile.specialties.length > 0) {
        profileData.specialties = updatedProfile.specialties;
      } else if (profile.hasOwnProperty('specialties')) {
        // If specialties is explicitly set to null/undefined/empty in the update, remove it
        profileData.specialties = null;
      }
      
      await firestore()
        .collection('user_profiles')
        .doc(userId)
        .set(profileData, { merge: true });
    }
    
    return updatedProfile;
  }
  
  /**
   * Update user role - can be either coach or trainee
   */
  async updateUserRole(role: UserRole): Promise<UserProfile> {
    return this.updateUserProfile({ role });
  }
  
  /**
   * Check if current user is a coach
   */
  async isCoach(): Promise<boolean> {
    const profile = await this.getCurrentUserProfile();
    return profile?.role === 'coach';
  }
  
  /**
   * Become a coach - updates the user's role to coach
   */
  async becomeCoach(coachInfo?: { bio?: string, specialties?: string[] }): Promise<UserProfile> {
    // Validate specialties is an array or undefined before passing it to updateUserProfile
    let validatedCoachInfo = { ...coachInfo };
    
    // For Firebase, ensure specialties is an array or null/undefined, not an empty array
    if (validatedCoachInfo.specialties && validatedCoachInfo.specialties.length === 0) {
      validatedCoachInfo.specialties = undefined;
    }
    
    return this.updateUserProfile({
      role: 'coach',
      ...validatedCoachInfo
    });
  }
}

export default new UserProfileService(); 
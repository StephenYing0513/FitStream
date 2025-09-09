import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { getApp } from '@react-native-firebase/app';

// Configuration flag to toggle between real auth and mock auth
// Set to true for mock auth, false for real Firebase auth
export const USE_MOCK_AUTH = false;

// Sample mock users for development
const MOCK_USERS = [
  {
    uid: 'mock-user-1',
    email: 'user@example.com',
    displayName: 'Test User',
    photoURL: null,
    emailVerified: true,
  },
  {
    uid: 'mock-user-2',
    email: 'trainer@example.com',
    displayName: 'Trainer Account',
    photoURL: null,
    emailVerified: true,
  }
];

// Current mock user
let currentMockUser: FirebaseAuthTypes.User | null = null;
// Mock auth state listeners
const mockAuthListeners: Array<(user: FirebaseAuthTypes.User | null) => void> = [];

// Convert a simple mock user object to a Firebase User type
const createMockFirebaseUser = (mockUser: any): FirebaseAuthTypes.User => {
  return {
    ...mockUser,
    metadata: {
      creationTime: Date.now().toString(),
      lastSignInTime: Date.now().toString(),
    },
    providerData: [],
    // Implement required methods
    delete: async () => {},
    getIdToken: async () => 'mock-token',
    getIdTokenResult: async () => ({ token: 'mock-token', claims: {}, signInProvider: 'password', expirationTime: '', authTime: '', issuedAtTime: '' }),
    reload: async () => {},
    toJSON: () => ({}),
    updateEmail: async () => {},
    updatePassword: async () => {},
    updateProfile: async (profile) => {
      if (currentMockUser) {
        currentMockUser.displayName = profile.displayName || currentMockUser.displayName;
        currentMockUser.photoURL = profile.photoURL || currentMockUser.photoURL;
        mockAuthListeners.forEach(listener => listener(currentMockUser));
      }
    },
    verifyBeforeUpdateEmail: async () => {},
    reauthenticateWithCredential: async () => ({ user: currentMockUser } as any),
  } as FirebaseAuthTypes.User;
};

// AuthService - abstraction over Firebase authentication
class AuthService {
  // Sign in with email/password
  async signIn(email: string, password: string): Promise<FirebaseAuthTypes.UserCredential> {
    if (USE_MOCK_AUTH) {
      console.log('MOCK AUTH: Signing in with:', email);
      
      // Find the mock user
      const mockUser = MOCK_USERS.find(user => user.email === email);
      if (!mockUser) {
        throw new Error('auth/user-not-found');
      }
      
      // Create a mock Firebase user
      currentMockUser = createMockFirebaseUser(mockUser);
      
      // Notify listeners
      mockAuthListeners.forEach(listener => listener(currentMockUser));
      
      return { user: currentMockUser } as FirebaseAuthTypes.UserCredential;
    } else {
      // Use real Firebase authentication
      return getApp().auth().signInWithEmailAndPassword(email, password);
    }
  }

  // Sign up with email/password
  async signUp(name: string, email: string, password: string): Promise<FirebaseAuthTypes.UserCredential> {
    if (USE_MOCK_AUTH) {
      console.log('MOCK AUTH: Creating account for:', email);
      
      // Check if user already exists
      if (MOCK_USERS.some(user => user.email === email)) {
        throw new Error('auth/email-already-in-use');
      }
      
      // Create new mock user
      const newMockUser = {
        uid: `mock-user-${Date.now()}`,
        email,
        displayName: name,
        photoURL: null,
        emailVerified: false,
      };
      
      // Add to mock users array
      MOCK_USERS.push(newMockUser);
      
      // Set as current user
      currentMockUser = createMockFirebaseUser(newMockUser);
      
      // Notify listeners
      mockAuthListeners.forEach(listener => listener(currentMockUser));
      
      return { user: currentMockUser } as FirebaseAuthTypes.UserCredential;
    } else {
      // Use real Firebase authentication
      const userCredential = await getApp().auth().createUserWithEmailAndPassword(email, password);
      
      // Add user to Firestore
      await firestore().collection('users').doc(userCredential.user.uid).set({
        name,
        email,
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
      
      // Update user profile
      await userCredential.user.updateProfile({
        displayName: name,
      });
      
      return userCredential;
    }
  }

  // Sign out
  async signOut(): Promise<void> {
    if (USE_MOCK_AUTH) {
      console.log('MOCK AUTH: Signing out');
      currentMockUser = null;
      mockAuthListeners.forEach(listener => listener(null));
    } else {
      return getApp().auth().signOut();
    }
  }

  // Send password reset email
  async sendPasswordResetEmail(email: string): Promise<void> {
    if (USE_MOCK_AUTH) {
      console.log('MOCK AUTH: Sending password reset email to:', email);
      // Just simulate success for mock auth
      return Promise.resolve();
    } else {
      return getApp().auth().sendPasswordResetEmail(email);
    }
  }

  // Set up auth state change listener
  onAuthStateChanged(listener: (user: FirebaseAuthTypes.User | null) => void): () => void {
    if (USE_MOCK_AUTH) {
      mockAuthListeners.push(listener);
      
      // Immediately call with current user
      listener(currentMockUser);
      
      // Return unsubscribe function
      return () => {
        const index = mockAuthListeners.indexOf(listener);
        if (index > -1) {
          mockAuthListeners.splice(index, 1);
        }
      };
    } else {
      return getApp().auth().onAuthStateChanged(listener);
    }
  }

  // Get current user
  getCurrentUser(): FirebaseAuthTypes.User | null {
    if (USE_MOCK_AUTH) {
      return currentMockUser;
    } else {
      return getApp().auth().currentUser;
    }
  }

  // Check if a user is signed in
  isSignedIn(): boolean {
    return this.getCurrentUser() !== null;
  }
}

export default new AuthService(); 
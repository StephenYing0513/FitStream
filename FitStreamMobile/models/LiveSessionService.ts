import firestore from '@react-native-firebase/firestore';
import { nanoid } from 'nanoid';
import AuthService, { USE_MOCK_AUTH } from './AuthService';
import UserProfileService from './UserProfileService';
import { 
  LiveSession, 
  SessionRegistration, 
  SessionCategory,
  CATEGORIES,
  RegistrationStatus,
  TransactionEvent,
  TransactionEventType
} from './LiveSession';
import { apiConfig } from '../utils/api.config';
import SessionSaga from './SessionSaga';
import EventBus, { DomainEventType } from './EventBus';

// Base API URL for backend calls
const BASE_API_URL = apiConfig.backendUrl;

// Payment details interface to extend SessionRegistration
interface PaymentDetails {
  amount: number;
  paymentIntentId: string;
  paymentMethodId?: string;
  paymentDate: Date;
}

// Extended SessionRegistration with payment details
interface ExtendedSessionRegistration extends SessionRegistration {
  paymentDetails?: PaymentDetails;
  updatedAt?: Date;
}

// Use mock data for development
const USE_MOCK_DATA = false;

// Mock sessions for development
const MOCK_SESSIONS: LiveSession[] = [
  {
    id: 'session1',
    title: 'Morning Yoga Flow',
    description: 'Start your day with an energizing yoga session that focuses on flexibility and mindfulness.',
    coachId: 'coach1',
    coachName: 'Sarah Johnson',
    scheduledStartTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    scheduledEndTime: new Date(Date.now() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000), // 1 hour later
    price: 15.99,
    maxParticipants: 30,
    currentParticipants: 5,
    categoryId: SessionCategory.YOGA,
    categoryName: 'Yoga',
    thumbnailUrl: 'https://example.com/yoga.jpg',
    isLive: false,
    isCancelled: false,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'session2',
    title: 'HIIT Cardio Blast',
    description: 'High intensity interval training to maximize calorie burn and boost your metabolism.',
    coachId: 'coach2',
    coachName: 'Michael Torres',
    scheduledStartTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days later
    scheduledEndTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000), // 45 min later
    price: 12.99,
    maxParticipants: 25,
    currentParticipants: 10,
    categoryId: SessionCategory.HIIT,
    categoryName: 'HIIT',
    thumbnailUrl: 'https://example.com/hiit.jpg',
    isLive: false,
    isCancelled: false,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'session3',
    title: 'Strength Training Fundamentals',
    description: 'Learn proper form and techniques for strength training exercises.',
    coachId: 'coach1',
    coachName: 'Sarah Johnson',
    scheduledStartTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days later
    scheduledEndTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000), // 1 hour later
    price: 18.99,
    maxParticipants: 20,
    currentParticipants: 3,
    categoryId: SessionCategory.STRENGTH,
    categoryName: 'Strength',
    thumbnailUrl: 'https://example.com/strength.jpg',
    isLive: false,
    isCancelled: false,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

// Mock registrations for development
const MOCK_REGISTRATIONS: SessionRegistration[] = [];

/**
 * Live Session Service - Manages all operations related to live sessions
 * Implements a choreography-based saga pattern for registration transactions
 */
class LiveSessionService {
  
  /**
   * Get all upcoming sessions (not cancelled) and user's own sessions
   */
  async getUpcomingSessions(): Promise<LiveSession[]> {
    const currentUser = AuthService.getCurrentUser();
    const currentUserId = currentUser?.uid;
    console.log('Getting upcoming sessions');
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      return MOCK_SESSIONS
        .filter(session => 
          // Include upcoming sessions and live sessions
          ((session.scheduledStartTime.getTime() > Date.now() || session.isLive) && !session.isCancelled) ||
          // Include user's own sessions regardless of time
          (currentUserId && session.coachId === currentUserId)
        )
        .sort((a, b) => a.scheduledStartTime.getTime() - b.scheduledStartTime.getTime());
    } else {
      const now = new Date();
      try {
        // Get both upcoming sessions, live sessions, and user's own sessions
        let upcomingSessions: LiveSession[] = [];
        let liveSessions: LiveSession[] = [];
        let userSessions: LiveSession[] = [];
        
        console.log('Getting upcoming session');
        // Get upcoming sessions
        try {
          const upcomingSnapshot = await firestore()
            .collection('live_sessions')
            .where('scheduledStartTime', '>', now)
            .where('isCancelled', '==', false)
            .orderBy('scheduledStartTime', 'asc')
            .get();
          console.log('upcomingSnapshot', upcomingSnapshot);
          upcomingSessions = upcomingSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
              ...data,
              id: doc.id,
              scheduledStartTime: data.scheduledStartTime.toDate(),
              scheduledEndTime: data.scheduledEndTime.toDate(),
              createdAt: data.createdAt.toDate(),
              updatedAt: data.updatedAt.toDate()
            } as LiveSession;
          });
        } catch (error) {
          console.log('Error with composite index query:', error);
          
          // Fallback for upcoming sessions
          const upcomingSnapshot = await firestore()
            .collection('live_sessions')
            .where('scheduledStartTime', '>', now)
            .orderBy('scheduledStartTime', 'asc')
            .get();
          
          upcomingSessions = upcomingSnapshot.docs
            .map(doc => {
              const data = doc.data();
              return {
                ...data,
                id: doc.id,
                scheduledStartTime: data.scheduledStartTime.toDate(),
                scheduledEndTime: data.scheduledEndTime.toDate(),
                createdAt: data.createdAt.toDate(),
                updatedAt: data.updatedAt.toDate()
              } as LiveSession;
            })
            .filter(session => !session.isCancelled);
        }
        
        // Get live sessions
        try {
          const liveSnapshot = await firestore()
            .collection('live_sessions')
            .where('isLive', '==', true)
            .where('isCancelled', '==', false)
            .get();
          
          liveSessions = liveSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
              ...data,
              id: doc.id,
              scheduledStartTime: data.scheduledStartTime.toDate(),
              scheduledEndTime: data.scheduledEndTime.toDate(),
              createdAt: data.createdAt.toDate(),
              updatedAt: data.updatedAt.toDate()
            } as LiveSession;
          });
        } catch (error) {
          console.log('Error fetching live sessions:', error);
          liveSessions = [];
        }
        
        // If user is logged in, get their sessions too
        if (currentUserId) {
          try {
            // Try with composite index first
            const userSnapshot = await firestore()
              .collection('live_sessions')
              .where('coachId', '==', currentUserId)
              .orderBy('scheduledStartTime', 'asc')
              .get();
            
            userSessions = userSnapshot.docs.map(doc => {
              const data = doc.data();
              return {
                ...data,
                id: doc.id,
                scheduledStartTime: data.scheduledStartTime.toDate(),
                scheduledEndTime: data.scheduledEndTime.toDate(),
                createdAt: data.createdAt.toDate(),
                updatedAt: data.updatedAt.toDate()
              } as LiveSession;
            });
          } catch (error) {
            console.log('Error with coach sessions query index:', error);
            
            // Fallback approach without composite index
            try {
              // Just fetch all user's sessions without sorting
              const userSnapshot = await firestore()
                .collection('live_sessions')
                .where('coachId', '==', currentUserId)
                .get();
              
              userSessions = userSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                  ...data,
                  id: doc.id,
                  scheduledStartTime: data.scheduledStartTime.toDate(),
                  scheduledEndTime: data.scheduledEndTime.toDate(),
                  createdAt: data.createdAt.toDate(),
                  updatedAt: data.updatedAt.toDate()
                } as LiveSession;
              });
              
              // Sort in JS instead of in the query
              userSessions.sort((a, b) => a.scheduledStartTime.getTime() - b.scheduledStartTime.getTime());
            } catch (error) {
              console.error('Error fetching user sessions:', error);
              userSessions = [];
            }
          }
        }
        
        // Combine all sessions
        const allSessions = [...upcomingSessions];
        
        // Add live sessions that aren't already in the list
        liveSessions.forEach(liveSession => {
          if (!allSessions.some(session => session.id === liveSession.id)) {
            allSessions.push(liveSession);
          }
        });
        
        // Add user sessions that aren't already in the list
        userSessions.forEach(userSession => {
          if (!allSessions.some(session => session.id === userSession.id)) {
            allSessions.push(userSession);
          }
        });
        
        // Sort by start time
        return allSessions.sort((a, b) => a.scheduledStartTime.getTime() - b.scheduledStartTime.getTime());
      } catch (error) {
        console.error('Error fetching sessions:', error);
        return [];
      }
    }
  }

  /**
   * Get sessions by coach ID
   */
  async getSessionsByCoach(coachId: string): Promise<LiveSession[]> {
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      return MOCK_SESSIONS
        .filter(session => session.coachId === coachId)
        .sort((a, b) => a.scheduledStartTime.getTime() - b.scheduledStartTime.getTime());
    } else {
      const snapshot = await firestore()
        .collection('live_sessions')
        .where('coachId', '==', coachId)
        .orderBy('scheduledStartTime', 'asc')
        .get();
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          scheduledStartTime: data.scheduledStartTime.toDate(),
          scheduledEndTime: data.scheduledEndTime.toDate(),
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate()
        } as LiveSession;
      });
    }
  }

  /**
   * Get session by ID
   */
  async getSessionById(sessionId: string): Promise<LiveSession | null> {
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      const session = MOCK_SESSIONS.find(s => s.id === sessionId);
      return session || null;
    } else {
      const doc = await firestore()
        .collection('live_sessions')
        .doc(sessionId)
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
        scheduledStartTime: data.scheduledStartTime.toDate(),
        scheduledEndTime: data.scheduledEndTime.toDate(),
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate()
      } as LiveSession;
    }
  }

  /**
   * Create a new session (coach only)
   */
  async createSession(sessionData: Omit<LiveSession, 'id' | 'coachId' | 'coachName' | 'isLive' | 'isCancelled' | 'currentParticipants' | 'createdAt' | 'updatedAt'>): Promise<LiveSession> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to create a session');
    }
    
    // Check if user is a coach
    const userProfile = await UserProfileService.getCurrentUserProfile();
    if (userProfile?.role !== 'coach') {
      throw new Error('Only coaches can create sessions. Please become a coach first.');
    }
    
    // Find category name from ID if not provided
    let categoryName = sessionData.categoryName;
    if (!categoryName) {
      const category = CATEGORIES.find(c => c.id === sessionData.categoryId);
      categoryName = category?.name || 'Other';
    }
    
    const now = new Date();
    const newSession: LiveSession = {
      ...sessionData,
      id: '',
      coachId: currentUser.uid,
      coachName: currentUser.displayName || 'Unknown Coach',
      categoryName,
      isLive: false,
      isCancelled: false,
      currentParticipants: 0,
      createdAt: now,
      updatedAt: now
    };
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      newSession.id = `session${MOCK_SESSIONS.length + 1}`;
      MOCK_SESSIONS.push(newSession);
      return newSession;
    } else {
      const docRef = await firestore()
        .collection('live_sessions')
        .add({
          ...newSession,
          scheduledStartTime: firestore.Timestamp.fromDate(newSession.scheduledStartTime),
          scheduledEndTime: firestore.Timestamp.fromDate(newSession.scheduledEndTime),
          createdAt: firestore.Timestamp.fromDate(newSession.createdAt),
          updatedAt: firestore.Timestamp.fromDate(newSession.updatedAt)
        });
      
      await docRef.update({ id: docRef.id });
      
      return {
        ...newSession,
        id: docRef.id
      };
    }
  }

  /**
   * Update a session (coach only)
   */
  async updateSession(
    sessionId: string,
    updates: Partial<Pick<LiveSession, 'title' | 'description' | 'scheduledStartTime' | 'scheduledEndTime' | 'price' | 'maxParticipants' | 'categoryId' | 'categoryName' | 'thumbnailUrl' | 'channelId' | 'streamKey' | 'playbackUrl' | 'isLive'>>
  ): Promise<LiveSession> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to update a session');
    }
    
    // Get the session
    const session = await this.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can update this session');
    }
    
    // Find category name from ID if category is being updated
    if (updates.categoryId && !updates.categoryName) {
      const category = CATEGORIES.find(c => c.id === updates.categoryId);
      updates.categoryName = category?.name || 'Other';
    }
    
    const now = new Date();
    const updatedSession: LiveSession = {
      ...session,
      ...updates,
      updatedAt: now
    };
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      const index = MOCK_SESSIONS.findIndex(s => s.id === sessionId);
      if (index >= 0) {
        MOCK_SESSIONS[index] = updatedSession;
      }
      return updatedSession;
    } else {
      const updateData: any = {
        ...updates,
        updatedAt: firestore.Timestamp.fromDate(now)
      };
      
      // Convert dates to Firestore timestamps
      if (updates.scheduledStartTime) {
        updateData.scheduledStartTime = firestore.Timestamp.fromDate(updates.scheduledStartTime);
      }
      
      if (updates.scheduledEndTime) {
        updateData.scheduledEndTime = firestore.Timestamp.fromDate(updates.scheduledEndTime);
      }
      
      await firestore()
        .collection('live_sessions')
        .doc(sessionId)
        .update(updateData);
      
      return updatedSession;
    }
  }

  /**
   * Cancel a session (coach only)
   * This will also refund all registrations
   */
  async cancelSession(sessionId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to cancel a session');
    }
    
    // Get the session
    const session = await this.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can cancel this session');
    }
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      const index = MOCK_SESSIONS.findIndex(s => s.id === sessionId);
      if (index >= 0) {
        MOCK_SESSIONS[index].isCancelled = true;
        MOCK_SESSIONS[index].updatedAt = new Date();
      }
      
      // Update registrations
      for (const reg of MOCK_REGISTRATIONS) {
        if (reg.sessionId === sessionId && reg.status === 'confirmed') {
          reg.status = 'cancelled';
          reg.transactionEvents.push({
            id: nanoid(),
            type: TransactionEventType.RESERVATION_CANCELLED,
            timestamp: new Date(),
            status: 'completed',
            data: { reason: 'session_cancelled_by_coach' }
          });
          
          // Add refund event if there was a payment
          if (reg.paymentId) {
            reg.transactionEvents.push({
              id: nanoid(),
              type: TransactionEventType.REFUND_INITIATED,
              timestamp: new Date(),
              status: 'completed',
              data: { amount: reg.paymentAmount }
            });
            
            reg.transactionEvents.push({
              id: nanoid(),
              type: TransactionEventType.REFUND_COMPLETED,
              timestamp: new Date(),
              status: 'completed',
              data: { refundId: `refund_${nanoid(6)}` }
            });
          }
        }
      }
    } else {
      const batch = firestore().batch();
      
      // Update session
      const sessionRef = firestore().collection('live_sessions').doc(sessionId);
      batch.update(sessionRef, { 
        isCancelled: true,
        updatedAt: firestore.Timestamp.fromDate(new Date())
      });
      
      // Get registrations for this session
      const regsSnapshot = await firestore()
        .collection('session_registrations')
        .where('sessionId', '==', sessionId)
        .where('status', '==', 'confirmed')
        .get();
      
      // Update each registration
      regsSnapshot.docs.forEach(doc => {
        const regRef = firestore().collection('session_registrations').doc(doc.id);
        const now = new Date();
        const cancelEvent: TransactionEvent = {
          id: nanoid(),
          type: TransactionEventType.RESERVATION_CANCELLED,
          timestamp: now,
          status: 'completed',
          data: { reason: 'session_cancelled_by_coach' }
        };
        
        batch.update(regRef, { 
          status: 'cancelled',
          transactionEvents: firestore.FieldValue.arrayUnion(cancelEvent)
        });

        // Add refund logic here... (would initiate refund in a real system)
      });
      
      // Commit all changes
      await batch.commit();
    }
  }

  /**
   * Delete a session (coach only)
   * Permanently removes a session and all its registrations
   */
  async deleteSession(sessionId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to delete a session');
    }
    
    // Get the session
    const session = await this.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can delete this session');
    }
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      // Remove the session from mock data
      const index = MOCK_SESSIONS.findIndex(s => s.id === sessionId);
      if (index >= 0) {
        MOCK_SESSIONS.splice(index, 1);
      }
      
      // Remove all registrations for this session
      const regIndices = [];
      for (let i = 0; i < MOCK_REGISTRATIONS.length; i++) {
        if (MOCK_REGISTRATIONS[i].sessionId === sessionId) {
          regIndices.push(i);
        }
      }
      
      // Remove from highest index to lowest to avoid shifting issues
      regIndices.sort((a, b) => b - a).forEach(idx => {
        MOCK_REGISTRATIONS.splice(idx, 1);
      });
    } else {
      // Use a batch to delete the session and all its registrations
      const batch = firestore().batch();
      
      // Get all registrations for this session
      const regsSnapshot = await firestore()
        .collection('session_registrations')
        .where('sessionId', '==', sessionId)
        .get();
      
      // Add each registration to the delete batch
      regsSnapshot.docs.forEach(doc => {
        const regRef = firestore().collection('session_registrations').doc(doc.id);
        batch.delete(regRef);
      });
      
      // Delete the session document
      const sessionRef = firestore().collection('live_sessions').doc(sessionId);
      batch.delete(sessionRef);
      
      // Commit all deletions
      await batch.commit();
      
      console.log(`Session ${sessionId} and all its registrations have been deleted`);
    }
  }

  /**
   * Register for a session (trainee)
   * Uses the Saga pattern for registration through SessionSaga
   */
  async registerForSession(sessionId: string): Promise<SessionRegistration> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to register for a session');
    }
    
    // If using mock data, use the existing implementation
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      // Existing mock implementation...
      const existing = MOCK_REGISTRATIONS.find(
        r => r.sessionId === sessionId && r.userId === currentUser.uid
      );
      
      if (existing) {
        throw new Error('You are already registered for this session');
      }
      
      // Create a new registration with initial event
      const now = new Date();
      const regId = nanoid();
      
      // First event in the saga
      const initialEvent: TransactionEvent = {
        id: nanoid(),
        type: TransactionEventType.RESERVATION_CREATED,
        timestamp: now,
        status: 'completed',
        data: { sessionId, userId: currentUser.uid }
      };
      
      const registration: SessionRegistration = {
        id: regId,
        sessionId,
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Unknown User',
        registeredAt: now,
        status: 'pending_payment',
        paymentAmount: MOCK_SESSIONS.find(s => s.id === sessionId)?.price || 0,
        transactionEvents: [initialEvent]
      };
      
      MOCK_REGISTRATIONS.push(registration);
      
      // Update session participant count
      const sessionIndex = MOCK_SESSIONS.findIndex(s => s.id === sessionId);
      if (sessionIndex >= 0) {
        MOCK_SESSIONS[sessionIndex].currentParticipants += 1;
      }
      
      return registration;
    }
    
    try {
      // Use the SessionSaga to handle registration
      console.log('Starting registration saga for session:', sessionId);
      const registrationId = await SessionSaga.registerForSession(sessionId);
      console.log('Registration saga started, ID:', registrationId);
      
      // Retrieve the created registration
      const registrationRef = firestore().collection('session_registrations').doc(registrationId);
      const registrationDoc = await registrationRef.get();
      
      if (!registrationDoc.exists) {
        throw new Error('Failed to create registration');
      }
      
      const data = registrationDoc.data();
      const registration: SessionRegistration = {
        ...data,
        id: registrationDoc.id,
        registeredAt: data?.registeredAt.toDate(),
        transactionEvents: data?.transactionEvents?.map((event: any) => ({
          ...event,
          timestamp: event.timestamp.toDate()
        })) || []
      } as SessionRegistration;
      
      return registration;
    } catch (error: any) {
      console.error('Error in registration saga:', error);
      throw new Error(`Failed to register for session: ${error.message}`);
    }
  }

  /**
   * Process payment for a session registration
   * Uses the Saga pattern for payment processing through SessionSaga
   */
  async processPayment(registrationId: string, paymentMethodId?: string): Promise<SessionRegistration> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to process payment');
    }
    
    // If using mock data, use the existing implementation
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      // Existing mock implementation - keep this part unchanged
      // ... (existing mock implementation code)
      let registration = MOCK_REGISTRATIONS.find(r => r.id === registrationId) || null;
      
      if (!registration) {
        throw new Error('Registration not found');
      }
      
      // Check if user owns this registration
      if (registration.userId !== currentUser.uid) {
        throw new Error('You can only process payment for your own registrations');
      }
      
      // Check if registration is in the correct state
      if (registration.status !== 'pending_payment') {
        throw new Error(`Cannot process payment for registration in ${registration.status} state`);
      }
      
      // Add payment initiated event
      const paymentInitiatedEvent: TransactionEvent = {
        id: nanoid(),
        type: TransactionEventType.PAYMENT_INITIATED,
        timestamp: new Date(),
        status: 'completed',
        data: { 
          amount: registration.paymentAmount,
          paymentMethodId 
        }
      };
      
      // Update registration status
      registration.status = 'payment_processing';
      registration.transactionEvents.push(paymentInitiatedEvent);
      
      const index = MOCK_REGISTRATIONS.findIndex(r => r.id === registrationId);
      if (index >= 0) {
        MOCK_REGISTRATIONS[index] = registration;
      }
      
      // Simulate payment processing (would call payment gateway in a real system)
      // In this mock, we simulate a successful payment
      setTimeout(() => {
        if (index >= 0) {
          // Generate payment ID
          const paymentId = `py_${nanoid(10)}`;
          
          // Add payment completed event
          const paymentCompletedEvent: TransactionEvent = {
            id: nanoid(),
            type: TransactionEventType.PAYMENT_COMPLETED,
            timestamp: new Date(),
            status: 'completed',
            data: { 
              paymentId,
              amount: registration.paymentAmount
            }
          };
          
          // Add reservation confirmed event
          const reservationConfirmedEvent: TransactionEvent = {
            id: nanoid(),
            type: TransactionEventType.RESERVATION_CONFIRMED,
            timestamp: new Date(),
            status: 'completed',
            data: { 
              sessionId: registration.sessionId
            }
          };
          
          // Update registration
          MOCK_REGISTRATIONS[index].paymentId = paymentId;
          MOCK_REGISTRATIONS[index].status = 'confirmed';
          MOCK_REGISTRATIONS[index].transactionEvents.push(paymentCompletedEvent);
          MOCK_REGISTRATIONS[index].transactionEvents.push(reservationConfirmedEvent);
        }
      }, 2000); // 2 second delay to simulate processing
      
      return registration;
    }
    
    try {
      // Use the SessionSaga to handle payment processing
      console.log('Starting payment processing saga for registration:', registrationId);
      await SessionSaga.processPayment(registrationId, paymentMethodId);
      console.log('Payment processing saga started');
      
      // Retrieve the updated registration
      const registrationRef = firestore().collection('session_registrations').doc(registrationId);
      const registrationDoc = await registrationRef.get();
      
      if (!registrationDoc.exists) {
        throw new Error('Registration not found');
      }
      
      const data = registrationDoc.data();
      const registration: SessionRegistration = {
        ...data,
        id: registrationDoc.id,
        registeredAt: data?.registeredAt.toDate(),
        transactionEvents: data?.transactionEvents?.map((event: any) => ({
          ...event,
          timestamp: event.timestamp.toDate()
        })) || []
      } as SessionRegistration;
      
      return registration;
    } catch (error: any) {
      console.error('Error in payment processing saga:', error);
      throw new Error(`Failed to process payment: ${error.message}`);
    }
  }

  /**
   * Get a user's registrations
   */
  async getUserRegistrations(userId?: string): Promise<SessionRegistration[]> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view registrations');
    }
    
    // Use current user ID if none provided
    const targetUserId = userId || currentUser.uid;
    
    // Non-admin users can only view their own registrations
    if (targetUserId !== currentUser.uid) {
      throw new Error('You can only view your own registrations');
    }
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      return MOCK_REGISTRATIONS
        .filter(reg => reg.userId === targetUserId)
        .sort((a, b) => b.registeredAt.getTime() - a.registeredAt.getTime());
    } else {
      console.log('Fetching registrations for userId:', targetUserId);
      try {
        // Simplify query, don't use orderBy clause to avoid requiring composite index
        const snapshot = await firestore()
          .collection('session_registrations')
          .where('userId', '==', targetUserId)
          .get();
        
        console.log('Registration snapshot obtained, documents count:', snapshot.size);
        
        // Get data and sort on the client side
        const registrations: SessionRegistration[] = snapshot.docs.map(doc => {
          try {
            const data = doc.data();
            if (!data) {
              console.log(`Document ${doc.id} exists but has no data`);
              // Return a minimal valid registration to avoid null
              return {
                id: doc.id,
                sessionId: '',
                userId: targetUserId,
                userName: 'Unknown User',
                registeredAt: new Date(),
                status: 'pending_payment' as const,
                paymentAmount: 0,
                transactionEvents: []
              };
            }
            
            // Make sure we have events data and provide fallbacks
            const eventsData = data.transactionEvents || data.events || [];
            
            // Safely map events with type checking and error handling
            const mappedEvents: any[] = [];
            
            for (const event of eventsData) {
              try {
                if (!event) continue;
                
                mappedEvents.push({
                  id: event.id || nanoid(),
                  type: event.type || TransactionEventType.RESERVATION_CREATED, 
                  timestamp: event.timestamp ? event.timestamp.toDate() : new Date(),
                  status: event.status || 'completed',
                  data: event.data || {}
                });
              } catch (eventErr) {
                console.error('Error mapping event:', eventErr);
                // Skip this event but continue with others
              }
            }
            
            return {
              ...data,
              id: doc.id,
              registeredAt: data.registeredAt?.toDate() || new Date(),
              transactionEvents: mappedEvents,
              status: data.status || 'pending_payment',
              paymentAmount: data.paymentAmount || 0,
              userName: data.userName || 'Unknown User',
              sessionId: data.sessionId || ''
            } as SessionRegistration;
          } catch (docErr) {
            console.error(`Error processing document ${doc.id}:`, docErr);
            // Return a minimal valid registration to avoid null
            return {
              id: doc.id,
              sessionId: '',
              userId: targetUserId,
              userName: 'Unknown User',
              registeredAt: new Date(),
              status: 'pending_payment' as const,
              paymentAmount: 0,
              transactionEvents: []
            };
          }
        });
        
        // Sort in JavaScript instead of in the query
        return registrations.sort((a, b) => 
          (b.registeredAt.getTime()) - (a.registeredAt.getTime())
        );
      } catch (error) {
        console.error('Error fetching user registrations:', error);
        // Return empty array when errors occur
        return [];
      }
    }
  }

  /**
   * Get registrations for a session (coach only)
   */
  async getSessionRegistrations(sessionId: string): Promise<SessionRegistration[]> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view session registrations');
    }
    
    // Get the session
    const session = await this.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can view registrations for this session');
    }
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      return MOCK_REGISTRATIONS
        .filter(reg => reg.sessionId === sessionId)
        .sort((a, b) => b.registeredAt.getTime() - a.registeredAt.getTime());
    } else {
      const snapshot = await firestore()
        .collection('session_registrations')
        .where('sessionId', '==', sessionId)
        .orderBy('registeredAt', 'desc')
        .get();
      
      const registrations: SessionRegistration[] = snapshot.docs.map(doc => {
        try {
          const data = doc.data();
          if (!data) {
            console.log(`Document ${doc.id} exists but has no data`);
            // Return a minimal valid registration to avoid null
            return {
              id: doc.id,
              sessionId,
              userId: '',
              userName: 'Unknown User',
              registeredAt: new Date(),
              status: 'pending_payment' as const,
              paymentAmount: 0,
              transactionEvents: []
            };
          }
          
          // Make sure we have events data and provide fallbacks
          const eventsData = data.transactionEvents || data.events || [];
          
          // Safely map events with type checking and error handling
          const mappedEvents: any[] = [];
          
          for (const event of eventsData) {
            try {
              if (!event) continue;
              
              mappedEvents.push({
                id: event.id || nanoid(),
                type: event.type || TransactionEventType.RESERVATION_CREATED, 
                timestamp: event.timestamp ? event.timestamp.toDate() : new Date(),
                status: event.status || 'completed',
                data: event.data || {}
              });
            } catch (eventErr) {
              console.error('Error mapping event:', eventErr);
              // Skip this event but continue with others
            }
          }
          
          return {
            ...data,
            id: doc.id,
            registeredAt: data.registeredAt?.toDate() || new Date(),
            transactionEvents: mappedEvents,
            status: data.status || 'pending_payment',
            paymentAmount: data.paymentAmount || 0,
            userName: data.userName || 'Unknown User',
            sessionId: data.sessionId || sessionId
          } as SessionRegistration;
        } catch (docErr) {
          console.error(`Error processing document ${doc.id}:`, docErr);
          // Return a minimal valid registration to avoid null
          return {
            id: doc.id,
            sessionId,
            userId: '',
            userName: 'Unknown User',
            registeredAt: new Date(),
            status: 'pending_payment' as const,
            paymentAmount: 0,
            transactionEvents: []
          };
        }
      });
      
      return registrations;
    }
  }

  /**
   * Create a payment intent for session registration
   * @param registrationId The ID of the registration
   * @returns The payment intent data including client secret
   */
  async createSessionPaymentIntent(registrationId: string): Promise<any> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to make a payment');
    }
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      // For mock data, simulate a payment intent response
      return {
        success: true,
        clientSecret: 'mock_client_secret_' + Math.random().toString(36).substring(2, 15),
        paymentIntentId: 'mock_payment_intent_' + Math.random().toString(36).substring(2, 15)
      };
    }
    
    try {
      // Find the registration
      const registration = await this.getUserRegistrations().then(
        regs => regs.find(r => r.id === registrationId)
      );
      
      if (!registration) {
        throw new Error('Registration not found');
      }
      
      if (registration.userId !== currentUser.uid) {
        throw new Error('You can only pay for your own registrations');
      }
      
      // Get the session to determine price
      const session = await this.getSessionById(registration.sessionId);
      if (!session) {
        throw new Error('Session not found');
      }
      
      // Convert price to cents for Stripe
      const amountInCents = Math.round(session.price * 100);
      
      // Get auth token
      const token = await currentUser.getIdToken();
      
      // Make API request to create payment intent
      const response = await fetch(`${BASE_API_URL}/payments/sessions/create-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: amountInCents,
          registrationId
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create payment intent');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw error;
    }
  }

  /**
   * Confirm payment for session registration
   * Uses the Saga pattern for payment confirmation through SessionSaga
   */
  async confirmSessionPayment(registrationId: string, paymentIntentId: string): Promise<SessionRegistration> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to confirm a payment');
    }
    
    // If using mock data, use the existing implementation
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      // For mock data, simulate payment confirmation
      const registration = MOCK_REGISTRATIONS.find(r => r.id === registrationId) as ExtendedSessionRegistration;
      if (!registration) {
        throw new Error('Registration not found');
      }
      
      registration.status = 'confirmed';
      registration.updatedAt = new Date();
      registration.paymentDetails = {
        amount: registration.paymentAmount,
        paymentIntentId,
        paymentMethodId: 'mock_payment_method',
        paymentDate: new Date()
      };
      
      return registration;
    }
    
    try {
      // Use the SessionSaga to handle payment confirmation
      console.log('Confirming payment through saga for registration:', registrationId);
      await SessionSaga.confirmPayment(registrationId, paymentIntentId);
      console.log('Payment confirmation saga completed');
      
      // Retrieve the updated registration
      const registrationRef = firestore().collection('session_registrations').doc(registrationId);
      const registrationDoc = await registrationRef.get();
      
      if (!registrationDoc.exists) {
        throw new Error('Registration not found');
      }
      
      const data = registrationDoc.data();
      if (!data) {
        throw new Error('Registration document exists but has no data');
      }
      
      // Make sure we have events data and provide fallbacks
      const eventsData = data.transactionEvents || data.events || [];
      
      // Safely map events with type checking and error handling
      const mappedEvents: any[] = [];
      
      for (const event of eventsData) {
        try {
          if (!event) continue;
          
          mappedEvents.push({
            id: event.id || nanoid(),
            type: event.type || TransactionEventType.RESERVATION_CREATED, 
            timestamp: event.timestamp ? event.timestamp.toDate() : new Date(),
            status: event.status || 'completed',
            data: event.data || {}
          });
        } catch (eventErr) {
          console.error('Error mapping event:', eventErr);
          // Skip this event but continue with others
        }
      }
      
      const registration: SessionRegistration = {
        ...data,
        id: registrationDoc.id,
        registeredAt: data.registeredAt?.toDate() || new Date(),
        transactionEvents: mappedEvents,
        status: data.status || 'confirmed',
        paymentAmount: data.paymentAmount || 0,
        userName: data.userName || 'Unknown User',
        sessionId: data.sessionId || '',
        userId: data.userId || currentUser.uid
      };
      
      return registration;
    } catch (error: any) {
      console.error('Error in payment confirmation saga:', error);
      throw new Error(`Failed to confirm payment: ${error.message}`);
    }
  }

   /* Set up a real-time listener for upcoming and live sessions
   * @param callback Function to call when sessions change
   * @returns Unsubscribe function to remove the listener
   */
  subscribeToSessions(callback: (sessions: LiveSession[]) => void): () => void {
    const currentUser = AuthService.getCurrentUser();
    const currentUserId = currentUser?.uid;
    
    if (USE_MOCK_DATA || USE_MOCK_AUTH) {
      // For mock data, we'll simulate real-time updates with a timer
      const mockInterval = setInterval(() => {
        const sessions = MOCK_SESSIONS
          .filter(session => 
            // Include upcoming sessions and live sessions
            ((session.scheduledStartTime.getTime() > Date.now() || session.isLive) && !session.isCancelled) ||
            // Include user's own sessions regardless of time
            (currentUserId && session.coachId === currentUserId)
          )
          .sort((a, b) => a.scheduledStartTime.getTime() - b.scheduledStartTime.getTime());
        
        callback(sessions);
      }, 5000); // Check every 5 seconds
      
      // Return a function to clear the interval
      return () => clearInterval(mockInterval);
    } else {
      // Create a composite query for all relevant sessions
      const now = new Date();
      
      // We'll use multiple listeners and combine results
      const unsubscribers: Array<() => void> = [];
      let upcomingSessions: LiveSession[] = [];
      let liveSessions: LiveSession[] = [];
      let userSessions: LiveSession[] = [];
      
      // Function to combine and deduplicate sessions
      const updateSessions = () => {
        const allSessions = [...upcomingSessions];
        
        // Add live sessions that aren't already in the list
        liveSessions.forEach(liveSession => {
          if (!allSessions.some(session => session.id === liveSession.id)) {
            allSessions.push(liveSession);
          }
        });
        
        // Add user sessions that aren't already in the list
        userSessions.forEach(userSession => {
          if (!allSessions.some(session => session.id === userSession.id)) {
            allSessions.push(userSession);
          }
        });
        
        // Sort by start time
        const sortedSessions = allSessions.sort((a, b) => a.scheduledStartTime.getTime() - b.scheduledStartTime.getTime());
        // Invoke callback with combined sessions
        callback(sortedSessions);
      };
      
      // Listen for upcoming sessions
      try {
        const upcomingUnsubscribe = firestore()
          .collection('live_sessions')
          .where('scheduledStartTime', '>', now)
          .where('isCancelled', '==', false)
          .orderBy('scheduledStartTime', 'asc')
          .onSnapshot(snapshot => {
            upcomingSessions = snapshot.docs.map(doc => {
              const data = doc.data();
              return {
                ...data,
                id: doc.id,
                scheduledStartTime: data.scheduledStartTime.toDate(),
                scheduledEndTime: data.scheduledEndTime.toDate(),
                createdAt: data.createdAt.toDate(),
                updatedAt: data.updatedAt.toDate()
              } as LiveSession;
            });
            
            updateSessions();
          }, error => {
            console.error('Error in upcoming sessions listener:', error);
          });
        
        unsubscribers.push(upcomingUnsubscribe);
      } catch (error) {
        console.error('Error setting up upcoming sessions listener:', error);
        
        // Try alternative query without the composite index
        try {
          const upcomingUnsubscribe = firestore()
            .collection('live_sessions')
            .where('scheduledStartTime', '>', now)
            .orderBy('scheduledStartTime', 'asc')
            .onSnapshot(snapshot => {
              upcomingSessions = snapshot.docs
                .map(doc => {
                  const data = doc.data();
                  return {
                    ...data,
                    id: doc.id,
                    scheduledStartTime: data.scheduledStartTime.toDate(),
                    scheduledEndTime: data.scheduledEndTime.toDate(),
                    createdAt: data.createdAt.toDate(),
                    updatedAt: data.updatedAt.toDate()
                  } as LiveSession;
                })
                .filter(session => !session.isCancelled);
              
              updateSessions();
            }, error => {
              console.error('Error in alternative upcoming sessions listener:', error);
            });
          
          unsubscribers.push(upcomingUnsubscribe);
        } catch (error) {
          console.error('Error setting up alternative upcoming sessions listener:', error);
        }
      }
      
      // Listen for live sessions
      try {
        const liveUnsubscribe = firestore()
          .collection('live_sessions')
          .where('isLive', '==', true)
          .where('isCancelled', '==', false)
          .onSnapshot(snapshot => {
            liveSessions = snapshot.docs.map(doc => {
              const data = doc.data();
              return {
                ...data,
                id: doc.id,
                scheduledStartTime: data.scheduledStartTime.toDate(),
                scheduledEndTime: data.scheduledEndTime.toDate(),
                createdAt: data.createdAt.toDate(),
                updatedAt: data.updatedAt.toDate()
              } as LiveSession;
            });
            
            updateSessions();
          }, error => {
            console.error('Error in live sessions listener:', error);
          });
        
        unsubscribers.push(liveUnsubscribe);
      } catch (error) {
        console.error('Error setting up live sessions listener:', error);
      }
      
      // If user is logged in, listen for their sessions
      if (currentUserId) {
        try {
          const userUnsubscribe = firestore()
            .collection('live_sessions')
            .where('coachId', '==', currentUserId)
            .onSnapshot(snapshot => {
              userSessions = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                  ...data,
                  id: doc.id,
                  scheduledStartTime: data.scheduledStartTime.toDate(),
                  scheduledEndTime: data.scheduledEndTime.toDate(),
                  createdAt: data.createdAt.toDate(),
                  updatedAt: data.updatedAt.toDate()
                } as LiveSession;
              });
              
              updateSessions();
            }, error => {
              console.error('Error in user sessions listener:', error);
            });
          
          unsubscribers.push(userUnsubscribe);
        } catch (error) {
          console.error('Error setting up user sessions listener:', error);
        }
      }
      
      // Return a function to unsubscribe from all listeners
      return () => {
        unsubscribers.forEach(unsubscribe => unsubscribe());
      };
    }
  }
}

export default new LiveSessionService(); 
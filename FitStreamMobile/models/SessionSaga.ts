import firestore from '@react-native-firebase/firestore';
import { nanoid } from 'nanoid';
import EventBus, { DomainEvent, DomainEventType, mapDomainToTransactionEventType } from './EventBus';
import AuthService from './AuthService';
import { LiveSession, SessionRegistration, TransactionEventType } from '../types';

/**
 * SessionSaga class implements the saga pattern for session management
 * Handles the complete lifecycle of session registration and payment processing
 */
class SessionSaga {
  private _initialized: boolean = false;
  
  /**
   * Initialize the saga by subscribing to relevant events
   */
  initialize(): void {
    if (this._initialized) return;
    
    // Subscribe to session events
    EventBus.subscribe(DomainEventType.REGISTRATION_CREATED, this.handleRegistrationCreated.bind(this));
    EventBus.subscribe(DomainEventType.PAYMENT_SUCCEEDED, this.handlePaymentSucceeded.bind(this));
    EventBus.subscribe(DomainEventType.PAYMENT_FAILED, this.handlePaymentFailed.bind(this));
    EventBus.subscribe(DomainEventType.REGISTRATION_CANCELLED, this.handleRegistrationCancelled.bind(this));
    
    this._initialized = true;
  }
  
  /**
   * Register for a session - initiates the saga
   * @param sessionId The ID of the session to register for
   * @returns The registration ID
   */
  async registerForSession(sessionId: string): Promise<string> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to register for a session');
    }
    
    this.initialize(); // Ensure saga is initialized
    
    // Get session details
    const sessionRef = firestore().collection('live_sessions').doc(sessionId);
    const sessionDoc = await sessionRef.get();
    
    if (!sessionDoc.exists) {
      throw new Error('Session not found');
    }
    
    const sessionData = sessionDoc.data() as LiveSession;
    
    // Check if session is cancelled
    if (sessionData.isCancelled) {
      throw new Error('This session has been cancelled');
    }
    
    // Check if session is full
    if (sessionData.currentParticipants >= sessionData.maxParticipants) {
      throw new Error('This session is full');
    }
    
    // Check if already registered
    const existingSnapshot = await firestore()
      .collection('session_registrations')
      .where('sessionId', '==', sessionId)
      .where('userId', '==', currentUser.uid)
      .get();
    
    // If there's an existing registration that's not cancelled, throw an error
    let registrationId = nanoid();
    
    if (!existingSnapshot.empty) {
      const registration = existingSnapshot.docs[0].data() as SessionRegistration;
      
      // If registration exists and is not cancelled, throw error
      if (registration.status !== 'cancelled') {
        throw new Error('You are already registered for this session');
      }
      
      // If registration is cancelled, reuse that registration ID
      registrationId = existingSnapshot.docs[0].id;
      console.log(`Reusing cancelled registration: ${registrationId}`);
    }
    
    // Generate a unique transaction ID for this saga
    const transactionId = nanoid();
    
    // Publish registration created event
    await EventBus.publish({
      type: DomainEventType.REGISTRATION_CREATED,
      aggregateId: registrationId,
      payload: {
        sessionId,
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Unknown User',
        paymentAmount: sessionData.price
      },
      metadata: {
        userId: currentUser.uid,
        transactionId
      }
    });
    
    return registrationId;
  }
  
  /**
   * Process payment for a registration
   * @param registrationId The ID of the registration
   * @param paymentMethodId Optional payment method ID
   */
  async processPayment(registrationId: string, paymentMethodId?: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to process payment');
    }
    
    this.initialize(); // Ensure saga is initialized
    
    // Get registration details
    const registrationRef = firestore().collection('session_registrations').doc(registrationId);
    const registrationDoc = await registrationRef.get();
    
    if (!registrationDoc.exists) {
      throw new Error('Registration not found');
    }
    
    const registrationData = registrationDoc.data() as SessionRegistration;
    
    // Check if user owns this registration
    if (registrationData.userId !== currentUser.uid) {
      throw new Error('You can only process payment for your own registrations');
    }
    
    // Check if registration is in the correct state
    if (registrationData.status !== 'pending_payment') {
      throw new Error(`Cannot process payment for registration in ${registrationData.status} state`);
    }
    
    // Generate a unique transaction ID for this payment
    const transactionId = nanoid();
    
    // Update registration status to payment_processing
    await registrationRef.update({
      status: 'payment_processing',
      updatedAt: firestore.Timestamp.fromDate(new Date())
    });
    
    // Publish payment initiated event
    await EventBus.publish({
      type: DomainEventType.PAYMENT_INITIATED,
      aggregateId: registrationId,
      payload: {
        amount: registrationData.paymentAmount,
        paymentMethodId,
        sessionId: registrationData.sessionId
      },
      metadata: {
        userId: currentUser.uid,
        transactionId
      }
    });
  }
  
  /**
   * Cancel a registration
   * @param registrationId The ID of the registration to cancel
   */
  async cancelRegistration(registrationId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to cancel a registration');
    }
    
    this.initialize(); // Ensure saga is initialized
    
    // Get registration details
    const registrationRef = firestore().collection('session_registrations').doc(registrationId);
    const registrationDoc = await registrationRef.get();
    
    if (!registrationDoc.exists) {
      throw new Error('Registration not found');
    }
    
    const registrationData = registrationDoc.data() as SessionRegistration;
    
    // Check if user owns this registration
    if (registrationData.userId !== currentUser.uid) {
      throw new Error('You can only cancel your own registrations');
    }
    
    // Generate a unique transaction ID for this cancellation
    const transactionId = nanoid();
    
    // Publish registration cancelled event
    await EventBus.publish({
      type: DomainEventType.REGISTRATION_CANCELLED,
      aggregateId: registrationId,
      payload: {
        sessionId: registrationData.sessionId,
        reason: 'cancelled_by_user'
      },
      metadata: {
        userId: currentUser.uid,
        transactionId
      }
    });
  }
  
  /**
   * Mark a payment as successful (called from payment handler)
   * @param registrationId The ID of the registration
   * @param paymentId The ID of the payment
   */
  async confirmPayment(registrationId: string, paymentId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to confirm a payment');
    }
    
    this.initialize(); // Ensure saga is initialized
    
    // Get registration details
    const registrationRef = firestore().collection('session_registrations').doc(registrationId);
    const registrationDoc = await registrationRef.get();
    
    if (!registrationDoc.exists) {
      throw new Error('Registration not found');
    }
    
    const registrationData = registrationDoc.data() as SessionRegistration;
    
    // Check if user is authorized (user owns the registration)
    if (registrationData.userId !== currentUser.uid) {
      throw new Error('You can only confirm payment for your own registrations');
    }
    
    // Generate a unique transaction ID for this confirmation
    const transactionId = nanoid();
    
    // Publish payment succeeded event
    await EventBus.publish({
      type: DomainEventType.PAYMENT_SUCCEEDED,
      aggregateId: registrationId,
      payload: {
        paymentId,
        sessionId: registrationData.sessionId,
        amount: registrationData.paymentAmount
      },
      metadata: {
        userId: currentUser.uid,
        transactionId
      }
    });
  }
  
  /**
   * Handle registration created event
   * Creates a registration record and increments participant count
   * Also handles reactivation of cancelled registrations
   */
  private async handleRegistrationCreated(event: DomainEvent): Promise<void> {
    const { sessionId, userId, userName, paymentAmount } = event.payload;
    const registrationId = event.aggregateId;
    
    try {
      // Use a transaction to ensure consistency
      await firestore().runTransaction(async transaction => {
        // Get the session
        const sessionRef = firestore().collection('live_sessions').doc(sessionId);
        const sessionDoc = await transaction.get(sessionRef);
        
        if (!sessionDoc.exists) {
          throw new Error('Session not found');
        }
        
        const sessionData = sessionDoc.data() as LiveSession;
        
        // Check if session is full (double-check)
        if (sessionData.currentParticipants >= sessionData.maxParticipants) {
          throw new Error('This session is full');
        }
        
        // Check if registration already exists (for reactivating cancelled registrations)
        const registrationRef = firestore().collection('session_registrations').doc(registrationId);
        const registrationDoc = await transaction.get(registrationRef);
        
        if (registrationDoc.exists) {
          const registrationData = registrationDoc.data() as SessionRegistration;
          
          // If the registration exists with pending_payment status, it's a retry or duplicate event - do nothing
          if (registrationData.status === 'pending_payment') {
            console.log(`Registration ${registrationId} already exists with pending_payment status, skipping creation`);
            return; // Exit transaction without making changes
          }
          
          // If the registration exists with any other status except cancelled, log and exit
          if (registrationData.status !== 'cancelled') {
            console.log(`Registration ${registrationId} already exists with status: ${registrationData.status}, skipping creation`);
            return; // Exit transaction without making changes or throwing error
          }
          
          // Update the existing cancelled registration
          transaction.update(registrationRef, {
            status: 'pending_payment',
            updatedAt: firestore.Timestamp.fromDate(new Date()),
            transactionEvents: firestore.FieldValue.arrayUnion({
              id: nanoid(),
              type: TransactionEventType.RESERVATION_REACTIVATED,
              timestamp: firestore.Timestamp.fromDate(new Date()),
              status: 'completed',
              data: { previousStatus: 'cancelled' }
            })
          });
          
          console.log(`Reactivated cancelled registration: ${registrationId}`);
          
          // Only increment participant count for reactivated registrations
          transaction.update(sessionRef, {
            currentParticipants: firestore.FieldValue.increment(1)
          });
        } else {
          // Create new registration record
          transaction.set(registrationRef, {
            id: registrationId,
            sessionId,
            userId,
            userName,
            registeredAt: firestore.Timestamp.fromDate(new Date()),
            status: 'pending_payment',
            paymentAmount,
            transactionEvents: [{
              id: nanoid(),
              type: TransactionEventType.RESERVATION_CREATED,
              timestamp: firestore.Timestamp.fromDate(new Date()),
              status: 'completed',
              data: { sessionId, userId }
            }]
          });
          
          // Increment participant count for new registrations
          transaction.update(sessionRef, {
            currentParticipants: firestore.FieldValue.increment(1)
          });
        }
      });
      
      console.log(`Registration processed: ${registrationId} for session: ${sessionId}`);
    } catch (error) {
      console.error('Error handling registration created event:', error);
      
      // Publish a compensating event if the registration failed
      await EventBus.publish({
        type: DomainEventType.REGISTRATION_CANCELLED,
        aggregateId: registrationId,
        payload: {
          sessionId,
          reason: 'registration_creation_failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        metadata: event.metadata
      });
    }
  }
  
  /**
   * Handle payment succeeded event
   * Updates registration status to confirmed
   */
  private async handlePaymentSucceeded(event: DomainEvent): Promise<void> {
    const { paymentId, sessionId } = event.payload;
    const registrationId = event.aggregateId;
    
    try {
      // Update registration status
      const registrationRef = firestore().collection('session_registrations').doc(registrationId);
      await registrationRef.update({
        status: 'confirmed',
        paymentId,
        updatedAt: firestore.Timestamp.fromDate(new Date()),
        transactionEvents: firestore.FieldValue.arrayUnion({
          id: nanoid(),
          type: TransactionEventType.PAYMENT_COMPLETED,
          timestamp: firestore.Timestamp.fromDate(new Date()),
          status: 'completed',
          data: { paymentId }
        })
      });
      
      // Publish registration confirmed event
      await EventBus.publish({
        type: DomainEventType.REGISTRATION_CONFIRMED,
        aggregateId: registrationId,
        payload: {
          sessionId
        },
        metadata: event.metadata
      });
      
      console.log(`Payment succeeded for registration: ${registrationId}`);
    } catch (error) {
      console.error('Error handling payment succeeded event:', error);
    }
  }
  
  /**
   * Handle payment failed event
   * Updates registration status to payment failed
   */
  private async handlePaymentFailed(event: DomainEvent): Promise<void> {
    const { error, sessionId } = event.payload;
    const registrationId = event.aggregateId;
    
    try {
      // Update registration status
      const registrationRef = firestore().collection('session_registrations').doc(registrationId);
      await registrationRef.update({
        status: 'payment_failed',
        updatedAt: firestore.Timestamp.fromDate(new Date()),
        transactionEvents: firestore.FieldValue.arrayUnion({
          id: nanoid(),
          type: TransactionEventType.PAYMENT_FAILED,
          timestamp: firestore.Timestamp.fromDate(new Date()),
          status: 'failed',
          data: { error }
        })
      });
      
      console.log(`Payment failed for registration: ${registrationId}`);
      
      // We don't automatically cancel registrations on payment failure
      // This allows the user to retry payment later
    } catch (error) {
      console.error('Error handling payment failed event:', error);
    }
  }
  
  /**
   * Handle registration cancelled event
   * Updates registration status to cancelled and decrements participant count
   */
  private async handleRegistrationCancelled(event: DomainEvent): Promise<void> {
    const { sessionId, reason } = event.payload;
    const registrationId = event.aggregateId;
    
    try {
      // Use a transaction to ensure consistency
      await firestore().runTransaction(async transaction => {
        // Get the registration
        const registrationRef = firestore().collection('session_registrations').doc(registrationId);
        const registrationDoc = await transaction.get(registrationRef);
        
        // If registration doesn't exist, it may have been a failed creation
        // In this case, we don't need to decrement participant count
        if (!registrationDoc.exists) {
          console.log(`Registration ${registrationId} not found, skipping cancellation`);
          return;
        }
        
        const registrationData = registrationDoc.data() as SessionRegistration;
        const currentStatus = registrationData.status;
        
        // If registration is already cancelled, do nothing
        if (currentStatus === 'cancelled') {
          console.log(`Registration ${registrationId} is already cancelled, skipping`);
          return;
        }
        
        // Update registration status
        transaction.update(registrationRef, {
          status: 'cancelled',
          updatedAt: firestore.Timestamp.fromDate(new Date()),
          transactionEvents: firestore.FieldValue.arrayUnion({
            id: nanoid(),
            type: TransactionEventType.RESERVATION_CANCELLED,
            timestamp: firestore.Timestamp.fromDate(new Date()),
            status: 'completed',
            data: { reason, previousStatus: currentStatus }
          })
        });
        
        // Only decrement participant count if the registration was in a status
        // that had previously incremented the count (e.g., confirmed, pending_payment)
        // Don't decrement if cancelling during payment processing or failed states
        if (currentStatus === 'confirmed' || 
            currentStatus === 'pending_payment' || 
            currentStatus === 'payment_processing') {
          
          // Decrement participant count in session
          const sessionRef = firestore().collection('live_sessions').doc(sessionId);
          transaction.update(sessionRef, {
            currentParticipants: firestore.FieldValue.increment(-1)
          });
          
          console.log(`Decremented participant count for session ${sessionId}`);
        } else {
          console.log(`Not decrementing participant count for status: ${currentStatus}`);
        }
      });
      
      console.log(`Registration cancelled: ${registrationId} for session: ${sessionId}`);
    } catch (error) {
      console.error('Error handling registration cancelled event:', error);
    }
  }
}

// Singleton instance
export default new SessionSaga(); 
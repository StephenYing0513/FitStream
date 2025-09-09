import firestore from '@react-native-firebase/firestore';
import { nanoid } from 'nanoid';
import { TransactionEventType } from '../types';

// Domain event types - make sure these match with TransactionEventType
export enum DomainEventType {
  // Session events
  SESSION_CREATED = 'session.created',
  SESSION_UPDATED = 'session.updated',
  SESSION_CANCELLED = 'session.cancelled',
  SESSION_STARTED = 'session.started',
  SESSION_ENDED = 'session.ended',
  
  // Registration events - map to existing TransactionEventType values
  REGISTRATION_CREATED = 'registration.created',
  REGISTRATION_CANCELLED = 'registration.cancelled',
  REGISTRATION_CONFIRMED = 'registration.confirmed',
  PARTICIPANT_ADDED = 'registration.participant_added',
  PARTICIPANT_REMOVED = 'registration.participant_removed',
  
  // Payment events - map to existing TransactionEventType values
  PAYMENT_INITIATED = 'payment.initiated',
  PAYMENT_SUCCEEDED = 'payment.succeeded',
  PAYMENT_FAILED = 'payment.failed',
  REFUND_INITIATED = 'payment.refund_initiated',
  REFUND_SUCCEEDED = 'payment.refund_succeeded',
  REFUND_FAILED = 'payment.refund_failed',
}

// Map from DomainEventType to TransactionEventType for storage compatibility
export const mapDomainToTransactionEventType = (type: DomainEventType): TransactionEventType => {
  switch (type) {
    case DomainEventType.REGISTRATION_CREATED:
      return TransactionEventType.RESERVATION_CREATED;
    case DomainEventType.REGISTRATION_CONFIRMED:
      return TransactionEventType.RESERVATION_CONFIRMED;
    case DomainEventType.REGISTRATION_CANCELLED:
      return TransactionEventType.RESERVATION_CANCELLED;
    case DomainEventType.PAYMENT_INITIATED:
      return TransactionEventType.PAYMENT_INITIATED;
    case DomainEventType.PAYMENT_SUCCEEDED:
      return TransactionEventType.PAYMENT_COMPLETED;
    case DomainEventType.PAYMENT_FAILED:
      return TransactionEventType.PAYMENT_FAILED;
    case DomainEventType.REFUND_INITIATED:
      return TransactionEventType.REFUND_INITIATED;
    case DomainEventType.REFUND_SUCCEEDED:
      return TransactionEventType.REFUND_COMPLETED;
    case DomainEventType.REFUND_FAILED:
      return TransactionEventType.REFUND_FAILED;
    default:
      return TransactionEventType.RESERVATION_CREATED;
  }
};

// Domain event interface
export interface DomainEvent {
  id: string;
  type: DomainEventType;
  timestamp: Date;
  aggregateId: string;  // ID of the entity this event relates to
  payload: any;
  metadata?: {
    userId?: string;
    transactionId?: string;
    [key: string]: any;
  };
}

// Subscriber function type
export type EventSubscriber = (event: DomainEvent) => Promise<void> | void;

/**
 * EventBus implementation for publishing and subscribing to domain events
 * This supports the Saga pattern for distributed transactions
 */
class EventBus {
  private subscribers: Map<DomainEventType, EventSubscriber[]> = new Map();
  private useFirestore: boolean = true; // Set to false for testing with in-memory events
  
  constructor() {
    // Initialize subscribers map
    Object.values(DomainEventType).forEach(type => {
      this.subscribers.set(type as DomainEventType, []);
    });
    
    // Initialize Firestore event listener if not in mock mode
    if (this.useFirestore) {
      this.initializeFirestoreEventListener();
    }
  }
  
  /**
   * Initialize Firestore event listener
   * Listens for new events in the events collection and processes them
   */
  private initializeFirestoreEventListener(): void {
    firestore()
      .collection('events')
      // Only listen for new events (created after subscription)
      .where('timestamp', '>=', firestore.Timestamp.now())
      .orderBy('timestamp', 'asc')
      .onSnapshot(snapshot => {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added') {
            const eventData = change.doc.data();
            const event: DomainEvent = {
              ...eventData,
              id: change.doc.id,
              timestamp: eventData.timestamp.toDate(),
              type: eventData.type as DomainEventType,
              aggregateId: eventData.aggregateId,
              payload: eventData.payload,
              metadata: eventData.metadata
            };
            
            // Process the event internally (notify subscribers)
            this.notifySubscribers(event);
          }
        });
      }, error => {
        console.error('Error listening to Firestore events:', error);
      });
  }
  
  /**
   * Publish an event
   * @param event The domain event to publish
   */
  async publish(event: Omit<DomainEvent, 'id' | 'timestamp'>): Promise<DomainEvent> {
    // Create a complete event with ID and timestamp
    const completeEvent: DomainEvent = {
      ...event,
      id: nanoid(),
      timestamp: new Date()
    };
    
    // Persist to Firestore if enabled
    if (this.useFirestore) {
      try {
        const eventRef = firestore().collection('events').doc(completeEvent.id);
        await eventRef.set({
          ...completeEvent,
          timestamp: firestore.Timestamp.fromDate(completeEvent.timestamp)
        });
      } catch (error) {
        console.error('Error persisting event to Firestore:', error);
        // Continue with in-memory processing even if persistence fails
      }
    }
    
    // Notify subscribers immediately (in-memory)
    await this.notifySubscribers(completeEvent);
    
    return completeEvent;
  }
  
  /**
   * Subscribe to a specific event type
   * @param eventType The type of event to subscribe to
   * @param subscriber The subscriber function to call when an event occurs
   * @returns A function to unsubscribe
   */
  subscribe(eventType: DomainEventType, subscriber: EventSubscriber): () => void {
    const subscribers = this.subscribers.get(eventType) || [];
    subscribers.push(subscriber);
    this.subscribers.set(eventType, subscribers);
    
    // Return unsubscribe function
    return () => {
      const currentSubscribers = this.subscribers.get(eventType) || [];
      this.subscribers.set(
        eventType,
        currentSubscribers.filter(s => s !== subscriber)
      );
    };
  }
  
  /**
   * Notify all subscribers of an event
   * @param event The event to notify subscribers about
   */
  private async notifySubscribers(event: DomainEvent): Promise<void> {
    const subscribers = this.subscribers.get(event.type) || [];
    
    // Execute subscribers sequentially to ensure order
    for (const subscriber of subscribers) {
      try {
        await subscriber(event);
      } catch (error) {
        console.error(`Error in event subscriber for ${event.type}:`, error);
        // Continue with other subscribers even if one fails
      }
    }
  }
}

// Singleton instance
export default new EventBus(); 
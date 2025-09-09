import { InteractionEvent } from './InteractionEvent';

/**
 * Interface for a realtime subscriber
 * 
 * This interface is used to subscribe to events in the realtime interaction model.
 * 
 * The update method is called when a new event is published.
 * The update method is called with the event that was published.
 * 
 */

export interface RealtimeSubscriber {
  update(e: InteractionEvent): void;
}
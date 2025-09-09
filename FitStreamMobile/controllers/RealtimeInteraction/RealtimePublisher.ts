// RealtimePublisher.ts
import { InteractionEvent } from '../../models/RealtimeInteraction/InteractionEvent';
import { RealtimeSubscriber } from '../../models/RealtimeInteraction/RealtimeSubscriber';

/**
 * 
 * This file contains the definition of the RealtimePublisher interface.
 * 
 * The RealtimePublisher interface is used to publish events to the realtime interaction model.
 * 
 * The RealtimePublisher interface is used to subscribe to events in the realtime interaction model.
 * 
 * The RealtimePublisher interface is used to unsubscribe from events in the realtime interaction model.
 * 
 * The RealtimePublisher interface is used to notify all subscribers of an event. 
 * 
 * The RealtimePublisher interface is used to dispose of the realtime interaction model.
 * 
 * The RealtimePublisher interface is used to send an interaction event to the realtime interaction model.
 * 
 */
export interface RealtimePublisher {
  subscribe(sub: RealtimeSubscriber): void;
  unsubscribe(sub: RealtimeSubscriber): void;
  notifyAll(event: InteractionEvent): void;
  dispose(): void;
  onEvent(callback: (event: InteractionEvent) => void): void;
  sendInteraction(event: InteractionEvent): void;
}
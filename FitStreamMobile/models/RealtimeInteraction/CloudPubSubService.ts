// CloudPubSubService.ts
import { InteractionEvent } from './InteractionEvent';

/**
 * Interface for a cloud pub/sub service
 * 
 * This interface is used to publish and subscribe to events in the cloud.
 * It is used to decouple the code that publishes and subscribes to events.
 * 
 * The interface is implemented by the FirestoreService and the AWSIVSChatService.
 * 
 */

export interface CloudPubSubService {
  publishEvent(event: InteractionEvent): Promise<void> | void;
  onEvent(callback: (event: InteractionEvent) => void): void;
  dispose?(): void;
}
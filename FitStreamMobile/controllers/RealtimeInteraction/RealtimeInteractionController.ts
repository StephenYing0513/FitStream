import { RealtimePublisher }      from './RealtimePublisher';
import { RealtimeSubscriber }     from '../../models/RealtimeInteraction/RealtimeSubscriber';
import { InteractionEvent }       from '../../models/RealtimeInteraction/InteractionEvent';
import { CloudPubSubService }     from '../../models/RealtimeInteraction/CloudPubSubService';
import { AWSIVSChatService }     from '../../models/RealtimeInteraction/Services/AWSIVSChatService';
import { FirestoreService } from '../../models/RealtimeInteraction/Services/FirestoreService';

/**
 * 
 * This file contains the implementation of the RealtimeInteractionController class.
 * 
 * The RealtimeInteractionController class is used to publish and subscribe to events in the realtime interaction model.  
 * 
 * The RealtimeInteractionController class is used to send an interaction event to the realtime interaction model.
 * 
 * The RealtimeInteractionController class is used to dispose of the realtime interaction model.
 * 
 * The RealtimeInteractionController class is used to notify all subscribers of an event.
 * 
 * The RealtimeInteractionController class is used to subscribe to events in the realtime interaction model.
 * 
 * The RealtimeInteractionController class is used to unsubscribe from events in the realtime interaction model.
 *  
 */
export class RealtimeInteractionController implements RealtimePublisher {
  private subs: RealtimeSubscriber[] = [];
  private chatService: CloudPubSubService;
  private firestoreService: CloudPubSubService;

  constructor(roomId: string, userId: string) {
    this.chatService = new AWSIVSChatService(roomId, userId);
    this.firestoreService = new FirestoreService();
    this.chatService.onEvent(e => this.notifyAll(e));
    this.firestoreService.onEvent(e => this.notifyAll(e));
  }

  subscribe(s: RealtimeSubscriber): void {
    this.subs.push(s);
  }
  unsubscribe(s: RealtimeSubscriber): void {
    this.subs = this.subs.filter(x => x !== s);
  }
  notifyAll(event: InteractionEvent): void {
    this.subs.forEach(s => s.update(event));
  }

  sendInteraction(event: InteractionEvent) {
    this.notifyAll(event);
    if (event.type === 'CHAT') {
      this.chatService.publishEvent(event);
    } else {
      this.firestoreService.publishEvent(event);
    }
  }

  dispose() {
    this.chatService.dispose?.();
    this.firestoreService.dispose?.();
  }

  onEvent(callback: (event: InteractionEvent) => void): void {
    this.chatService.onEvent(callback);
    this.firestoreService.onEvent(callback);
  }
}
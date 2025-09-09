import { RealtimeSubscriber } from '../RealtimeSubscriber';
import { InteractionEvent } from '../InteractionEvent';
import { ViewScreenModel } from '../../LiveStream/ViewScreenModel';
import { FirestoreService } from '../Services/FirestoreService';

/**
 * 
 * This file contains the implementation of the LikeSubscriber class.
 * 
 * The LikeSubscriber class is used to subscribe and unsubscribe to like events in the realtime interaction model.
 * 
 * The LikeSubscriber class is used to update the like count in the ViewScreenModel. It implements an optimized ui update method.
 * 
 */ 
export class LikeSubscriber implements RealtimeSubscriber {
  private model: ViewScreenModel;
  private updateView: () => void;
  private unsubscribeLikeListener: () => void;

  constructor(model: ViewScreenModel, updateView: () => void, streamId: string) {
    this.model = model;
    this.updateView = updateView;
    this.unsubscribeLikeListener = FirestoreService.listenLikeCount(streamId,(count: number) => {
        this.model.setLikeCount(count);
        this.updateView();
      }
    );
  }

  update(event: InteractionEvent) {
    if (event.type === 'LIKE') {
      this.model.addLike();
      this.updateView();
    }
  }

  dispose() {
    this.unsubscribeLikeListener?.();
  }
}
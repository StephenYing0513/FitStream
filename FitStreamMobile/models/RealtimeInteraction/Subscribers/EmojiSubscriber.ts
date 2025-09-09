// Subscribers/EmojiSubscriber.ts
import { RealtimeSubscriber } from '../RealtimeSubscriber';
import { InteractionEvent, InteractionType } from '../InteractionEvent';
import { ViewScreenModel } from '../../LiveStream/ViewScreenModel';
import { FirestoreService } from '../Services/FirestoreService';

/**
 * This file contains the implementation of the EmojiSubscriber class.
 * 
 * The EmojiSubscriber class is used to subscribe and unsubscribe to emoji events in the realtime interaction model.
 * 
 * The EmojiSubscriber class is used to update the emoji count in the ViewScreenModel. It implements an optimized ui update method.
 * 
 */
export class EmojiSubscriber implements RealtimeSubscriber {

  private model: ViewScreenModel;
  private updateView: () => void;
  private unsubscribeEmojiListeners: (() => void)[] = [];

  constructor(model: ViewScreenModel, updateView: () => void, streamId: string) {
    this.model = model;
    this.updateView = updateView;
    const emojis = ['😭', '😂', '😱'];
    for (const emoji of emojis) {
      const unsubscribe = FirestoreService.listenEmojiCount(streamId, emoji, (count: number) => {
        this.model.setEmojiCount(emoji, count);
        this.updateView();
      });
      this.unsubscribeEmojiListeners.push(unsubscribe);
    }
  }

  update(event: InteractionEvent) {
    if (event.type === 'EMOJI') {
      this.model.addEmoji(event.content);
      this.updateView();
    }
  }
  dispose() {
    this.unsubscribeEmojiListeners.forEach(unsubscribe => unsubscribe());
  }

}
// Subscribers/ChatSubscriber.ts
import { RealtimeSubscriber } from '../RealtimeSubscriber';
import { InteractionEvent } from '../InteractionEvent';
import { Comment, ViewScreenModel } from '../../LiveStream/ViewScreenModel';
import { FlatList } from 'react-native';

/**
 * This file contains the implementation of the ChatSubscriber class.
 * 
 * The ChatSubscriber class is used to subscribe and unsubscribe to chat events in the realtime interaction model.
 * 
 * The ChatSubscriber class is used to update the chat list in the ViewScreenModel. It implements an optimized ui update method.
 * 
 */
export class ChatSubscriber implements RealtimeSubscriber {
  private model: ViewScreenModel;
  private updateView: () => void;
  private commentsListRef: React.RefObject<FlatList<Comment> | null>;
  private username: string;
  

  constructor(model: ViewScreenModel, updateView: () => void, commentsListRef: React.RefObject<FlatList<Comment> | null>, username: string) {
    this.model = model;
    this.updateView = updateView;
    this.commentsListRef = commentsListRef;
    this.username = username;
  }

  update(event: InteractionEvent) {
    if (event.type === 'CHAT') {
      if(event.userId !== this.username) {
        this.model.addComment(event.userId, event.content);
      }
      this.updateView();
      this.commentsListRef.current?.scrollToEnd({ animated: true });
    }
  }
}
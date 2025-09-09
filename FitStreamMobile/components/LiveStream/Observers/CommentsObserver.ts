import { BroadcastModel } from '../../../models/LiveStream/BroadcastModel';
import { BroadcastEventObserver, BroadcastEventType } from '../../../models/LiveStream/BroadcastEventSystem';
import { Comment } from '../../../models/LiveStream/ViewScreenModel';

export interface CommentsState {
  comments: Comment[];
}

type CommentsStateUpdater = (state: Partial<CommentsState>) => void;

export class CommentsObserver implements BroadcastEventObserver {
  private model: BroadcastModel | null = null;
  private updateState: CommentsStateUpdater | null = null;
  private scrollToEnd: (() => void) | null = null;

  registerComponent(
    model: BroadcastModel,
    updateState: CommentsStateUpdater,
    scrollToEnd: () => void
  ) {
    this.model = model;
    this.updateState = updateState;
    this.scrollToEnd = scrollToEnd;
    
    // Subscribe to relevant events
    const eventManager = model.getEventManager();
    eventManager.subscribe(BroadcastEventType.COMMENTS_UPDATED, this);
    
    // Initialize state with current values
    this.updateState({
      comments: [...model.comments]
    });
  }

  unregister() {
    if (this.model) {
      const eventManager = this.model.getEventManager();
      eventManager.unsubscribe(BroadcastEventType.COMMENTS_UPDATED, this);
      this.model = null;
      this.updateState = null;
      this.scrollToEnd = null;
    }
  }

  // Observer pattern - update method
  update(model: BroadcastModel, eventType: BroadcastEventType): void {
    if (!this.updateState) return;
    
    if (eventType === BroadcastEventType.COMMENTS_UPDATED) {
      this.updateState({
        comments: [...model.comments]
      });
      
      // Scroll to end after update
      if (this.scrollToEnd) {
        setTimeout(() => {
          this.scrollToEnd?.();
        }, 100);
      }
    }
  }

  // Get the initial state
  getInitialState(model: BroadcastModel): CommentsState {
    return {
      comments: [...model.comments]
    };
  }
} 
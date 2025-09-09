import { BroadcastModel } from '../../../models/LiveStream/BroadcastModel';
import { BroadcastEventObserver, BroadcastEventType } from '../../../models/LiveStream/BroadcastEventSystem';
import { SessionReadyStatus } from '../../../models/LiveStream/BroadcastModel';

export interface BroadcastScreenState {
  readyStatus: SessionReadyStatus;
  isConnected: boolean;
  mirrored: boolean;
  likeCount?: number;
  cryEmojiCount?: number;
  laughEmojiCount?: number;
  shockEmojiCount?: number;
}

type BroadcastScreenStateUpdater = (state: Partial<BroadcastScreenState>) => void;

export class BroadcastScreenObserver implements BroadcastEventObserver {
  private model: BroadcastModel | null = null;
  private updateState: BroadcastScreenStateUpdater | null = null;

  registerComponent(
    model: BroadcastModel,
    updateState: BroadcastScreenStateUpdater
  ) {
    this.model = model;
    this.updateState = updateState;
    
    // Subscribe to relevant events
    const eventManager = model.getEventManager();
    eventManager.subscribe(BroadcastEventType.READY_STATUS_CHANGED, this);
    eventManager.subscribe(BroadcastEventType.STATE_CHANGED, this);
    eventManager.subscribe(BroadcastEventType.CAMERA_POSITION_CHANGED, this);
    eventManager.subscribe(BroadcastEventType.COMMENTS_UPDATED, this);
    
    // Initialize state with current values
    this.updateState({
      readyStatus: model.readyStatus,
      isConnected: model.isConnected,
      mirrored: model.isMirrored,
      likeCount: model.likeCount,
      cryEmojiCount: model.cryEmojiCount,
      laughEmojiCount: model.laughEmojiCount,
      shockEmojiCount: model.shockEmojiCount
    });
  }

  unregister() {
    if (this.model) {
      const eventManager = this.model.getEventManager();
      eventManager.unsubscribe(BroadcastEventType.READY_STATUS_CHANGED, this);
      eventManager.unsubscribe(BroadcastEventType.STATE_CHANGED, this);
      eventManager.unsubscribe(BroadcastEventType.CAMERA_POSITION_CHANGED, this);
      eventManager.unsubscribe(BroadcastEventType.COMMENTS_UPDATED, this);
      this.model = null;
      this.updateState = null;
    }
  }

  // Observer pattern - update method
  update(model: BroadcastModel, eventType: BroadcastEventType): void {
    if (!this.updateState) return;
    
    switch (eventType) {
      case BroadcastEventType.READY_STATUS_CHANGED:
        this.updateState({
          readyStatus: model.readyStatus
        });
        break;
      case BroadcastEventType.STATE_CHANGED:
        this.updateState({
          isConnected: model.isConnected
        });
        break;
      case BroadcastEventType.CAMERA_POSITION_CHANGED:
        this.updateState({
          mirrored: model.isMirrored
        });
        break;
      case BroadcastEventType.COMMENTS_UPDATED:
        this.updateState({
          likeCount: model.likeCount,
          cryEmojiCount: model.cryEmojiCount,
          laughEmojiCount: model.laughEmojiCount,
          shockEmojiCount: model.shockEmojiCount
        });
        break;
    }
  }

  // Get the initial state
  getInitialState(model: BroadcastModel): BroadcastScreenState {
    return {
      readyStatus: model.readyStatus,
      isConnected: model.isConnected,
      mirrored: model.isMirrored
    };
  }
} 
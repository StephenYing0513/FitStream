import { BroadcastModel } from '../../../models/LiveStream/BroadcastModel';
import { BroadcastEventObserver, BroadcastEventType } from '../../../models/LiveStream/BroadcastEventSystem';

export interface TopControlsState {
  isMuted: boolean;
  isCameraOff: boolean;
}

type TopControlsStateUpdater = (state: Partial<TopControlsState>) => void;

export class TopControlsObserver implements BroadcastEventObserver {
  private model: BroadcastModel | null = null;
  private updateState: TopControlsStateUpdater | null = null;

  registerComponent(
    model: BroadcastModel,
    updateState: TopControlsStateUpdater
  ) {
    this.model = model;
    this.updateState = updateState;
    
    // Subscribe to relevant events
    const eventManager = model.getEventManager();
    eventManager.subscribe(BroadcastEventType.MUTE_CHANGED, this);
    eventManager.subscribe(BroadcastEventType.CAMERA_OFF_CHANGED, this);
    
    // Initialize state with current values
    this.updateState({
      isMuted: model.isMuted,
      isCameraOff: model.isCameraOff
    });
  }

  unregister() {
    if (this.model) {
      const eventManager = this.model.getEventManager();
      eventManager.unsubscribe(BroadcastEventType.MUTE_CHANGED, this);
      eventManager.unsubscribe(BroadcastEventType.CAMERA_OFF_CHANGED, this);
      this.model = null;
      this.updateState = null;
    }
  }

  // Observer pattern - update method
  update(model: BroadcastModel, eventType: BroadcastEventType): void {
    if (!this.updateState) return;
    
    switch (eventType) {
      case BroadcastEventType.MUTE_CHANGED:
        this.updateState({ isMuted: model.isMuted });
        break;
      case BroadcastEventType.CAMERA_OFF_CHANGED:
        this.updateState({ isCameraOff: model.isCameraOff });
        break;
    }
  }

  // Get the initial state
  getInitialState(model: BroadcastModel): TopControlsState {
    return {
      isMuted: model.isMuted,
      isCameraOff: model.isCameraOff
    };
  }
} 
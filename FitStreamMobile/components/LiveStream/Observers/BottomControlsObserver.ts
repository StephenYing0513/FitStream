import { BroadcastModel } from '../../../models/LiveStream/BroadcastModel';
import { BroadcastEventObserver, BroadcastEventType } from '../../../models/LiveStream/BroadcastEventSystem';

export interface BottomControlsState {
  isConnected: boolean;
  isConnecting: boolean;
}

type BottomControlsStateUpdater = (state: Partial<BottomControlsState>) => void;

export class BottomControlsObserver implements BroadcastEventObserver {
  private model: BroadcastModel | null = null;
  private updateState: BottomControlsStateUpdater | null = null;

  registerComponent(
    model: BroadcastModel,
    updateState: BottomControlsStateUpdater
  ) {
    this.model = model;
    this.updateState = updateState;
    
    // Subscribe to relevant events
    const eventManager = model.getEventManager();
    eventManager.subscribe(BroadcastEventType.STATE_CHANGED, this);
    
    // Initialize state with current values
    this.updateState({
      isConnected: model.isConnected,
      isConnecting: model.isConnecting
    });
  }

  unregister() {
    if (this.model) {
      const eventManager = this.model.getEventManager();
      eventManager.unsubscribe(BroadcastEventType.STATE_CHANGED, this);
      this.model = null;
      this.updateState = null;
    }
  }

  // Observer pattern - update method
  update(model: BroadcastModel, eventType: BroadcastEventType): void {
    if (!this.updateState) return;
    
    if (eventType === BroadcastEventType.STATE_CHANGED) {
      this.updateState({
        isConnected: model.isConnected,
        isConnecting: model.isConnecting
      });
    }
  }

  // Get the initial state
  getInitialState(model: BroadcastModel): BottomControlsState {
    return {
      isConnected: model.isConnected,
      isConnecting: model.isConnecting
    };
  }
} 
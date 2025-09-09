import { BroadcastModel } from '../../../models/LiveStream/BroadcastModel';
import { BroadcastEventObserver, BroadcastEventType } from '../../../models/LiveStream/BroadcastEventSystem';

export interface LiveIndicatorState {
  isConnected: boolean;
}

type LiveIndicatorStateUpdater = (state: Partial<LiveIndicatorState>) => void;

export class LiveIndicatorObserver implements BroadcastEventObserver {
  private model: BroadcastModel | null = null;
  private updateState: LiveIndicatorStateUpdater | null = null;

  registerComponent(
    model: BroadcastModel,
    updateState: LiveIndicatorStateUpdater
  ) {
    this.model = model;
    this.updateState = updateState;
    
    // Subscribe to relevant events
    this.model.getEventManager().subscribe(BroadcastEventType.STATE_CHANGED, this);
    
    // Initialize state with current values
    this.updateState({
      isConnected: this.model.isConnected
    });
  }

  unregister() {
    if (this.model) {
      this.model.getEventManager().unsubscribe(BroadcastEventType.STATE_CHANGED, this);
      this.model = null;
      this.updateState = null;
    }
  }

  // Observer pattern - update method
  update(model: BroadcastModel, eventType: BroadcastEventType): void {
    if (!this.updateState) return;
    
    if (eventType === BroadcastEventType.STATE_CHANGED) {
      this.updateState({
        isConnected: model.isConnected
      });
    }
  }

  // Get the initial state
  getInitialState(model: BroadcastModel): LiveIndicatorState {
    return {
      isConnected: model.isConnected
    };
  }
} 
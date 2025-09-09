import { BroadcastModel } from '../../../models/LiveStream/BroadcastModel';
import { BroadcastEventObserver, BroadcastEventType } from '../../../models/LiveStream/BroadcastEventSystem';

export interface StreamAnalyticsState {
  networkHealth: string;
  broadcastQuality: string;
  audioRms: number;
  audioPeak: number;
  isConnected: boolean;
}

type StreamAnalyticsStateUpdater = (state: Partial<StreamAnalyticsState>) => void;

export class StreamAnalyticsObserver implements BroadcastEventObserver {
  private model: BroadcastModel | null = null;
  private updateState: StreamAnalyticsStateUpdater | null = null;

  registerComponent(
    model: BroadcastModel,
    updateState: StreamAnalyticsStateUpdater
  ) {
    this.model = model;
    this.updateState = updateState;
    
    // Subscribe to relevant events
    const eventManager = model.getEventManager();
    eventManager.subscribe(BroadcastEventType.AUDIO_STATS_CHANGED, this);
    eventManager.subscribe(BroadcastEventType.NETWORK_STATS_CHANGED, this);
    eventManager.subscribe(BroadcastEventType.STATE_CHANGED, this);
    
    // Initialize state with current values
    this.updateState({
      networkHealth: model.networkHealth.toString(),
      broadcastQuality: model.broadcastQuality.toString(),
      audioRms: model.audioStats.rms,
      audioPeak: model.audioStats.peak,
      isConnected: model.isConnected
    });
  }

  unregister() {
    if (this.model) {
      const eventManager = this.model.getEventManager();
      eventManager.unsubscribe(BroadcastEventType.AUDIO_STATS_CHANGED, this);
      eventManager.unsubscribe(BroadcastEventType.NETWORK_STATS_CHANGED, this);
      eventManager.unsubscribe(BroadcastEventType.STATE_CHANGED, this);
      this.model = null;
      this.updateState = null;
    }
  }

  // Observer pattern - update method
  update(model: BroadcastModel, eventType: BroadcastEventType): void {
    if (!this.updateState) return;
    
    switch (eventType) {
      case BroadcastEventType.AUDIO_STATS_CHANGED:
        this.updateState({
          audioRms: model.audioStats.rms,
          audioPeak: model.audioStats.peak
        });
        break;
      case BroadcastEventType.NETWORK_STATS_CHANGED:
        this.updateState({
          networkHealth: model.networkHealth.toString(),
          broadcastQuality: model.broadcastQuality.toString()
        });
        break;
      case BroadcastEventType.STATE_CHANGED:
        this.updateState({
          isConnected: model.isConnected
        });
        break;
    }
  }

  // Get the initial state
  getInitialState(model: BroadcastModel): StreamAnalyticsState {
    return {
      networkHealth: model.networkHealth.toString(),
      broadcastQuality: model.broadcastQuality.toString(),
      audioRms: model.audioStats.rms,
      audioPeak: model.audioStats.peak,
      isConnected: model.isConnected
    };
  }
} 
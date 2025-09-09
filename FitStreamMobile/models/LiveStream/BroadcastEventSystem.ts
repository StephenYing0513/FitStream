// BroadcastEventSystem.ts
import { BroadcastModel } from './BroadcastModel';

// Define all possible broadcast events
export enum BroadcastEventType {
  STATE_CHANGED = 'STATE_CHANGED',
  MUTE_CHANGED = 'MUTE_CHANGED',
  CAMERA_POSITION_CHANGED = 'CAMERA_POSITION_CHANGED',
  CAMERA_OFF_CHANGED = 'CAMERA_OFF_CHANGED',
  AUDIO_STATS_CHANGED = 'AUDIO_STATS_CHANGED',
  NETWORK_STATS_CHANGED = 'NETWORK_STATS_CHANGED',
  COMMENTS_UPDATED = 'COMMENTS_UPDATED',
  READY_STATUS_CHANGED = 'READY_STATUS_CHANGED',
  ASPECT_MODE_CHANGED = 'ASPECT_MODE_CHANGED',
}

// Observer interface
export interface BroadcastEventObserver {
  update(model: BroadcastModel, eventType: BroadcastEventType): void;
}

// Publisher interface
export interface BroadcastEventPublisher {
  subscribe(eventType: BroadcastEventType, observer: BroadcastEventObserver): void;
  unsubscribe(eventType: BroadcastEventType, observer: BroadcastEventObserver): void;
  notify(eventType: BroadcastEventType): void;
}

// Implementation of the publisher
export class BroadcastEventManager implements BroadcastEventPublisher {
  private model: BroadcastModel;
  private observers: Map<BroadcastEventType, BroadcastEventObserver[]> = new Map();
  
  constructor(model: BroadcastModel) {
    this.model = model;
    
    // Initialize the map with empty arrays for all event types
    Object.values(BroadcastEventType).forEach(eventType => {
      this.observers.set(eventType as BroadcastEventType, []);
    });
  }
  
  subscribe(eventType: BroadcastEventType, observer: BroadcastEventObserver): void {
    const observers = this.observers.get(eventType) || [];
    if (!observers.includes(observer)) {
      observers.push(observer);
      this.observers.set(eventType, observers);
    }
  }
  
  unsubscribe(eventType: BroadcastEventType, observer: BroadcastEventObserver): void {
    const observers = this.observers.get(eventType) || [];
    const index = observers.indexOf(observer);
    if (index !== -1) {
      observers.splice(index, 1);
      this.observers.set(eventType, observers);
    }
  }
  
  unsubscribeFromAll(observer: BroadcastEventObserver): void {
    Object.values(BroadcastEventType).forEach(eventType => {
      this.unsubscribe(eventType as BroadcastEventType, observer);
    });
  }
  
  notify(eventType: BroadcastEventType): void {
    const observers = this.observers.get(eventType) || [];
    observers.forEach(observer => {
      observer.update(this.model, eventType);
    });
  }
} 
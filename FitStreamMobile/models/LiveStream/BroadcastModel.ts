// BroadcastModel.ts
import {
  CameraPosition,
  CameraPreviewAspectMode,
  NetworkHealth,
  BroadcastQuality,
  StateStatusUnion,
  IAudioStats,
  ITransmissionStatistics,
} from 'amazon-ivs-react-native-broadcast';
import { Comment } from '../LiveStream/ViewScreenModel';
import { BroadcastEventManager, BroadcastEventType } from './BroadcastEventSystem';
import { FirestoreService } from '../RealtimeInteraction/Services/FirestoreService';

// Define custom state types
export type ExtendedStateStatusUnion = StateStatusUnion | 'WAITING_FOR_CONNECTION' | 'WAITING_FOR_DISCONNECTION';

// Define constants for custom states
export const WAITING_FOR_CONNECTION = 'WAITING_FOR_CONNECTION' as const;
export const WAITING_FOR_DISCONNECTION = 'WAITING_FOR_DISCONNECTION' as const;

export enum SessionReadyStatus {
  None = 'NONE',
  Ready = 'READY',
  NotReady = 'NOT_READY',
}

export interface IBroadcastModel {
  likeCount: number;
  cryEmojiCount: number;
  laughEmojiCount: number;
  shockEmojiCount: number;
  readonly stateStatus: ExtendedStateStatusUnion;
  readonly readyStatus: SessionReadyStatus;
  readonly isMuted: boolean;
  readonly isMirrored: boolean;
  readonly aspectMode: CameraPreviewAspectMode;
  readonly cameraPosition: CameraPosition;
  readonly audioStats: {
    readonly rms: number;
    readonly peak: number;
  };
  readonly networkHealth: NetworkHealth | string;
  readonly broadcastQuality: BroadcastQuality | string;
  readonly streamConfig: {
    readonly channelId: string;
    readonly streamId: string | null;
    readonly rtmpsUrl: string;
    readonly streamKey: string;
    readonly videoConfig: {
      readonly width: number;
      readonly height: number;
      readonly bitrate: number;
      readonly targetFrameRate: number;
      readonly keyframeInterval: number;
      readonly isBFrames: boolean;
      readonly isAutoBitrate: boolean;
      readonly maxBitrate: number;
      readonly minBitrate: number;
    };
    readonly audioConfig: {
      readonly bitrate: number;
    };
  };
}

export const INITIAL_BROADCAST_STATE_STATUS = 'INVALID' as const;


export class BroadcastModel implements IBroadcastModel {
  // State variables
  public stateStatus: ExtendedStateStatusUnion = INITIAL_BROADCAST_STATE_STATUS;
  public readyStatus: SessionReadyStatus = SessionReadyStatus.None;
  public isMuted: boolean = false;
  public isCameraOff: boolean = false;
  public aspectMode: CameraPreviewAspectMode = 'fill';
  public cameraPosition: CameraPosition = 'back';
  public isMirrored: boolean = false;
  public commentInputText: string = '';
  public likeCount: number = 0;
  public cryEmojiCount: number = 0;
  public laughEmojiCount: number = 0;
  public shockEmojiCount: number = 0;

  public audioStats = {
    rms: 0,
    peak: 0,
  };
  public networkHealth: NetworkHealth | string = '';
  public broadcastQuality: BroadcastQuality | string = '';

  public readonly streamConfig = {
    channelId: "none",
    streamId: "none",
    rtmpsUrl: "none",
    streamKey: "none",
    videoConfig: {
      width: 1920,
      height: 1080,
      bitrate: 1500000,
      targetFrameRate: 60,
      keyframeInterval: 2,
      isBFrames: true,
      isAutoBitrate: true,
      maxBitrate: 3000000,
      minBitrate: 1500000,
    },
    audioConfig: {
      bitrate: 128000,
    },
  };

  public comments: Comment[] = [
    {
      id: '1',
      username: 'Start',
      text: 'Start the live workout session!',
    },
  ];

  // Event manager for the new Publisher-Observer pattern
  private eventManager: BroadcastEventManager;

  constructor() {
    this.eventManager = new BroadcastEventManager(this);
  }

  // Get the event manager to allow components to subscribe to events
  public getEventManager(): BroadcastEventManager {
    return this.eventManager;
  }

  addComment(username: string, text: string, avatar?: string): void {
    const newComment: Comment = {
      id: Date.now().toString(),
      username,
      text,
    };
    this.comments = [...this.comments, newComment];
    this.commentInputText = ''; // Clear input after adding
    
    // Notify specific observers about comment updates
    this.eventManager.notify(BroadcastEventType.COMMENTS_UPDATED);
    
  }

  // State getters
  get isConnecting(): boolean {
    return this.stateStatus === 'CONNECTING' || this.stateStatus === 'WAITING_FOR_CONNECTION';
  }

  get isConnected(): boolean {
    return this.stateStatus === 'CONNECTED';
  }

  get isDisconnected(): boolean {
    return this.stateStatus === 'DISCONNECTED';
  }
  
  get isWaitingForConnection(): boolean {
    return this.stateStatus === WAITING_FOR_CONNECTION;
  }
  
  get isWaitingForDisconnection(): boolean {
    return this.stateStatus === WAITING_FOR_DISCONNECTION;
  }

  get isStartButtonVisible(): boolean {
    return (
      this.isDisconnected || this.stateStatus === INITIAL_BROADCAST_STATE_STATUS
    );
  }

  // State update methods with event notifications
  updateReadyStatus(isReady: boolean): void {
    this.readyStatus = isReady
      ? SessionReadyStatus.Ready
      : SessionReadyStatus.NotReady;
      
    // Notify specific observers about ready status change
    this.eventManager.notify(BroadcastEventType.READY_STATUS_CHANGED);
    
  }

  updateStateStatus(status: ExtendedStateStatusUnion): void {
    this.stateStatus = status;
    // Notify specific observers about state change
    this.eventManager.notify(BroadcastEventType.STATE_CHANGED);
  }

  updateAudioStats(stats: IAudioStats): void {
    this.audioStats = {
      ...this.audioStats,
      ...stats,
    };
    
    // Notify specific observers about audio stats change
    this.eventManager.notify(BroadcastEventType.AUDIO_STATS_CHANGED);
  }

  updateTransmissionStatistics(stats: ITransmissionStatistics): void {
    this.networkHealth = stats.networkHealth;
    this.broadcastQuality = stats.broadcastQuality;
    
    // Notify specific observers about network stats change
    this.eventManager.notify(BroadcastEventType.NETWORK_STATS_CHANGED);
  }

  toggleMute(): void {
    this.isMuted = !this.isMuted;
    
    // Notify specific observers about mute change
    this.eventManager.notify(BroadcastEventType.MUTE_CHANGED);
  }

  toggleMirror(): void {
    this.isMirrored = !this.isMirrored;
  }

  toggleCameraOff(): void {
    this.isCameraOff = !this.isCameraOff;
    
    // Notify specific observers about camera off change
    this.eventManager.notify(BroadcastEventType.CAMERA_OFF_CHANGED);
  }

  toggleCameraPosition(): void {
    this.cameraPosition = this.cameraPosition === 'back' ? 'front' : 'back';
    this.isMirrored = this.cameraPosition === 'front';
    
    // Notify specific observers about camera position change
    this.eventManager.notify(BroadcastEventType.CAMERA_POSITION_CHANGED);
  }

  setAspectMode(mode: CameraPreviewAspectMode): void {
    this.aspectMode = mode;
    
    // Notify specific observers about aspect mode change
    this.eventManager.notify(BroadcastEventType.ASPECT_MODE_CHANGED);
  }

  // Add a method to update comments
  updateComments(newComments: Comment[]): void {
    this.comments = newComments;
    
    // Notify specific observers about comments update
    this.eventManager.notify(BroadcastEventType.COMMENTS_UPDATED);
  }

  setEmojiCount(emoji: string, count: number): void {
    if (emoji === '😭') {
      this.cryEmojiCount = count;
    } else if (emoji === '😂') {
      this.laughEmojiCount = count;
    } else {
      this.shockEmojiCount = count;
    }
    // 触发事件通知
    this.eventManager.notify(BroadcastEventType.COMMENTS_UPDATED);
  }
  
  setLikeCount(count: number): void {
    this.likeCount = count;
    // 触发事件通知
    this.eventManager.notify(BroadcastEventType.COMMENTS_UPDATED);
  }
}

import { useEffect, useState } from 'react';
import { UserModel } from '../UserModel';

export interface ChannelData {
  id: string;
  userId: string;
  channelName: string;
  playbackUrl: string;
  live: boolean;
  rtmpEndpoint?: string;
  streamKey?: string;
  user?: UserModel | null;
}

export class LiveChannelsModel {
  liveChannels: ChannelData[] = [];
  isLoading: boolean = true;
  error: string | null = null;

  constructor() {
    this.liveChannels = [];
    this.isLoading = true;
    this.error = null;
  }

  setLiveChannels(channels: ChannelData[]): void {
    this.liveChannels = channels;
  }

  setLoading(loading: boolean): void {
    this.isLoading = loading;
  }

  setError(error: string | null): void {
    this.error = error;
  }

  updateChannelLiveStatus(channelId: string, isLive: boolean): void {
    this.liveChannels = this.liveChannels.map(channel => {
      if (channel.id === channelId) {
        return { ...channel, live: isLive };
      }
      return channel;
    });
  }

  updateChannelUserInfo(channelId: string, user: UserModel): void {
    this.liveChannels = this.liveChannels.map(channel => {
      if (channel.id === channelId) {
        return { ...channel, user };
      }
      return channel;
    });
  }
}

// Custom hook to use LiveChannelsModel
export const useLiveChannelsModel = () => {
  const [model] = useState(() => new LiveChannelsModel());
  const [, setUpdateCount] = useState(0);

  // Function to force re-render when model changes
  const updateView = () => setUpdateCount(prev => prev + 1);

  return {
    model,
    updateView
  };
}; 
import { useEffect, useRef } from 'react';
import firestore from '@react-native-firebase/firestore';
import { LiveChannelsModel, ChannelData } from '../../models/LiveStream/LiveChannelsModel';
import { fetchUserById } from '../../utils/userUtil';

export class LiveChannelsController {
  private model: LiveChannelsModel;
  private updateView: () => void;
  private channelsListener: (() => void) | null = null;

  constructor(model: LiveChannelsModel, updateView: () => void) {
    this.model = model;
    this.updateView = updateView;
  }

  /**
   * Fetch all channels from Firestore
   */
  async fetchAllChannels(): Promise<void> {
    try {
      this.model.setLoading(true);
      this.model.setError(null);
      this.updateView();

      // Get all channels from Firestore
      const channelsSnapshot = await firestore()
        .collection('channels')
        .get();

      if (channelsSnapshot.empty) {
        this.model.setLiveChannels([]);
        this.model.setLoading(false);
        this.updateView();
        return;
      }

      // Convert the snapshot to ChannelData objects
      const channels: ChannelData[] = channelsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          userId: data.userId || '',
          channelName: data.channelName || '',
          playbackUrl: data.playbackUrl || '',
          live: data.live === true,
          rtmpEndpoint: data.rtmpEndpoint,
          streamKey: data.streamKey,
        };
      });

      // Update the model with the fetched channels
      this.model.setLiveChannels(channels);
      
      // Fetch user info for each channel
      await this.fetchUsersForChannels(channels);

      this.model.setLoading(false);
      this.updateView();
    } catch (error: any) {
      console.error('Error fetching channels:', error);
      this.model.setError(error.message || 'Failed to fetch channels');
      this.model.setLoading(false);
      this.updateView();
    }
  }

  /**
   * Set up a real-time listener for channel documents
   */
  setupChannelsListener(): void {
    // Clean up any existing listener
    if (this.channelsListener) {
      this.channelsListener();
      this.channelsListener = null;
    }

    // Set up a new listener for the channels collection
    this.channelsListener = firestore()
      .collection('channels')
      .onSnapshot(
        snapshot => {
          // Handle changes in the channels collection
          snapshot.docChanges().forEach(async change => {
            const docData = change.doc.data();
            const channelId = change.doc.id;

            if (change.type === 'added') {
              // New channel added
              const newChannel: ChannelData = {
                id: channelId,
                userId: docData.userId || '',
                channelName: docData.channelName || '',
                playbackUrl: docData.playbackUrl || '',
                live: docData.live === true,
                rtmpEndpoint: docData.rtmpEndpoint,
                streamKey: docData.streamKey,
              };

              // Check if this channel is already in our list
              const existingIndex = this.model.liveChannels.findIndex(ch => ch.id === channelId);
              if (existingIndex === -1) {
                // Add new channel to the list
                this.model.liveChannels = [...this.model.liveChannels, newChannel];
                
                // Fetch user info for this channel
                const user = await fetchUserById(newChannel.userId);
                if (user) {
                  this.model.updateChannelUserInfo(channelId, user);
                }
              }
            } else if (change.type === 'modified') {
              // Channel was modified
              const updatedChannel = this.model.liveChannels.find(ch => ch.id === channelId);
              if (updatedChannel) {
                // Update the live status if it changed
                if (updatedChannel.live !== (docData.live === true)) {
                  this.model.updateChannelLiveStatus(channelId, docData.live === true);
                }
              }
            } else if (change.type === 'removed') {
              // Channel was deleted
              this.model.liveChannels = this.model.liveChannels.filter(ch => ch.id !== channelId);
            }

            this.updateView();
          });
        },
        error => {
          console.error('Error listening to channels:', error);
          this.model.setError('Failed to listen for channel updates');
          this.updateView();
        }
      );
  }

  /**
   * Fetch user information for each channel
   */
  private async fetchUsersForChannels(channels: ChannelData[]): Promise<void> {
    // Fetch user information for each channel in parallel
    const fetchPromises = channels.map(async channel => {
      try {
        const user = await fetchUserById(channel.userId);
        if (user) {
          this.model.updateChannelUserInfo(channel.id, user);
        }
      } catch (error) {
        console.error(`Error fetching user for channel ${channel.id}:`, error);
      }
    });

    // Wait for all user fetch operations to complete
    await Promise.all(fetchPromises);
    this.updateView();
  }

  /**
   * Clean up resources when component unmounts
   */
  cleanup(): void {
    if (this.channelsListener) {
      this.channelsListener();
      this.channelsListener = null;
    }
  }
}

// Custom hook to use LiveChannelsController
export const useLiveChannelsController = (
  model: LiveChannelsModel,
  updateView: () => void
) => {
  const controllerRef = useRef<LiveChannelsController | null>(null);

  // Initialize controller if it doesn't exist
  if (!controllerRef.current) {
    controllerRef.current = new LiveChannelsController(model, updateView);
  }

  const controller = controllerRef.current;

  // Set up initial data and listeners
  useEffect(() => {
    // Fetch initial channel data
    controller.fetchAllChannels();

    // Set up real-time listeners
    controller.setupChannelsListener();

    // Clean up when component unmounts
    return () => {
      controller.cleanup();
    };
  }, []);

  return {
    controller
  };
}; 
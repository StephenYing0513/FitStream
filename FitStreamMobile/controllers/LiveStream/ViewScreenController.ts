import { useCallback, useEffect, useRef } from 'react';
import { Alert, Dimensions } from 'react-native';
import { ViewScreenModel } from '../../models/LiveStream/ViewScreenModel';
import { fetchUserChannelInfo } from '../../utils/ivsUtil';
import { fetchUserById, followUser, unfollowUser } from '../../utils/userUtil';
import type { IVSPlayerRef } from 'amazon-ivs-react-native-player';
import { UserModel } from '../../models/UserModel';
import firestore from '@react-native-firebase/firestore';

export class ViewScreenController {
  private model: ViewScreenModel;
  private updateView: () => void;
  private controlsTimer: NodeJS.Timeout | null = null;
  private playerRef: React.RefObject<IVSPlayerRef | null> | null = null;
  private channelListener: (() => void) | null = null;

  constructor(model: ViewScreenModel, updateView: () => void) {
    this.model = model;
    this.updateView = updateView;
  }

  setPlayerRef(ref: React.RefObject<IVSPlayerRef | null>): void {
    this.playerRef = ref;
  }

  async fetchStreamData(userId: string | undefined): Promise<void> {
    try {
      this.model.setLoading(true);
      this.model.setError(null);
      this.updateView();
      
      if (!userId) {
        this.model.setError('No user ID provided');
        this.model.setLoading(false);
        this.updateView();
        return;
      }
      
      // Fetch channel information from Firebase
      const channelData = await fetchUserChannelInfo(userId);
      
      // Check if the channel is currently live
      const isLive = channelData.live === true;
      this.model.setIsLive(isLive);
      
      // Set the stream URL regardless of live status (we'll handle the display in the view)
      this.model.setStreamUrl(channelData.playbackUrl);

      this.model.setChannelId(channelData.channelName.split('-').pop() ?? '');

      // Set a default streamer name from the channel data
      const defaultName = channelData.channelName?.split('-').pop()?.substring(0, 8) || 'Trainer';
      this.model.setStreamerName(defaultName);
      
      // Fetch user information from Firestore using the channel's userId
      await this.fetchUserData(channelData.userId);
      
      // Set up a real-time listener to monitor the 'live' field
      this.setupChannelListener(userId);
      
      this.model.setLoading(false);
      this.updateView();
    } catch (err: any) {
      
      this.model.setError(err.message);
      this.model.setLoading(false);

      this.updateView();
    }
  }

  /**
   * Handle follow/unfollow actions for the streamer
   */
  async handleToggleFollow(): Promise<void> {
    try {
      if (!this.model.streamerUser) {
        console.warn('No streamer user to follow');
        return;
      }
      
      const streamerId = this.model.streamerUser.id;
      const currentlyFollowing = this.model.streamerUser.isFollowedByCurrentUser;
      
      let success: boolean;
      
      if (currentlyFollowing) {
        // Unfollow action
        success = await unfollowUser(streamerId);
        if (success && this.model.streamerUser) {
          this.model.streamerUser.isFollowedByCurrentUser = false;
          this.model.streamerUser.followersCount = Math.max(0, this.model.streamerUser.followersCount - 1);
        }
      } else {
        // Follow action
        success = await followUser(streamerId);
        if (success && this.model.streamerUser) {
          this.model.streamerUser.isFollowedByCurrentUser = true;
          this.model.streamerUser.followersCount += 1;
        }
      }
      
      // Update the view
      if (success) {
        this.updateView();
      } else {
        Alert.alert(
          'Operation Failed',
          currentlyFollowing ? 'Failed to unfollow, please try again later' : 'Failed to follow, please try again later'
        );
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      Alert.alert('Operation Failed', 'An error occurred, please try again later');
    }
  }

  /**
   * Set up a real-time listener for the channel document to monitor the 'live' field
   */
  private setupChannelListener(userId: string): void {
    // Clean up any existing listener first
    if (this.channelListener) {
      this.channelListener();
      this.channelListener = null;
    }

    // Set up a new listener
    this.channelListener = firestore()
      .collection('channels')
      .where('userId', '==', userId)
      .limit(1)
      .onSnapshot(snapshot => {
        if (!snapshot.empty) {
          const channelData = snapshot.docs[0].data();
          const isLive = channelData.live === true;
          
          // Update the model only if the live status has changed
          if (this.model.isLive !== isLive) {
            console.log(`Channel live status changed: ${isLive}`);
            this.model.setIsLive(isLive);
            this.updateView();
          }
        }
      }, error => {
        console.error('Error listening to channel updates:', error);
      });
  }

  /**
   * Clean up the real-time listener when component unmounts
   */
  cleanup(): void {
    if (this.channelListener) {
      this.channelListener();
      this.channelListener = null;
    }
    
    if (this.controlsTimer) {
      clearTimeout(this.controlsTimer);
    }
  }

  /**
   * Fetch user data from Firestore
   */
  private async fetchUserData(userId: string): Promise<void> {
    try {
      if (!userId) {
        console.warn('No userId provided to fetch user data');
        return;
      }
      
      // Use our utility function instead of direct Firestore calls
      const userData = await fetchUserById(userId);
      
      if (userData) {
        this.model.setStreamerUser(userData);
        console.log('User data fetched successfully:', userData.name);
      } else {
        console.warn('Could not find user data for ID:', userId);
      }
      
      this.updateView();
    } catch (error) {
      console.error('Error fetching user data:', error);
      // Not setting error in the model since this is a non-critical operation
    }
  }

  startViewerCountUpdater(): NodeJS.Timeout {
    // Simulate viewer count updating
    return setInterval(() => {
      // Random change between -1 and +1
      const delta = Math.floor(Math.random() * 3) - 1;
      this.model.incrementViewerCount(delta);
      this.updateView();
    }, 10000);
  }

  resetControlsTimer(): void {
    if (this.controlsTimer) {
      clearTimeout(this.controlsTimer);
    }
    
    if (this.model.controlsVisible) {
      this.controlsTimer = setTimeout(() => {
        this.model.setControlsVisibility(false);
        this.updateView();
      }, 3000);
    }
  }

  toggleControls(): void {
    this.model.toggleControlsVisibility();
    this.resetControlsTimer();
    this.updateView();
  }

  // Comment and like handling methods
  handleCommentInputChange(text: string): void {
    this.model.setCommentInputText(text);
    this.updateView();
  }

  handleAddComment(): void {
    if (this.model.commentInputText.trim() === '') {
      return;
    }
    
    this.model.addComment(
      'Me', 
      this.model.commentInputText,
    );
    this.updateView();
  }

  handleLike(): void {
    this.updateView();
  }

  // Tip related functions
  handleShowTipDialog(): void {
    this.model.showTipDialog();
    this.updateView();
  }
  
  handleHideTipDialog(): void {
    this.model.hideTipDialog();
    this.updateView();
  }
  
  handleTipSuccess(amount: number): void {
    this.model.setTipAmount(amount);
    
    // Add system message to comments stream
    this.model.addComment(
      'System',
      `You have sent a $${amount} tip to ${this.model.streamerName}!`,
      'https://ui-avatars.com/api/?name=FS&background=f4801e&color=fff'
    );
    
    this.updateView();
  }

  // This method handles orientation change, now just for tracking
  handleOrientationChange(isLandscape: boolean): void {
    // Just update landscape state without fullscreen
    this.model.handleOrientationChange(isLandscape);
    this.updateView();
  }

  // Check for device orientation
  checkOrientation(): void {
    const { width, height } = Dimensions.get('window');
    const isLandscape = width > height;
    
    // If the device orientation changed from the current model state
    if (isLandscape !== this.model.isLandscape) {
      this.handleOrientationChange(isLandscape);
    }
  }

  // Setup orientation change listener
  setupOrientationListener(): () => void {
    // Listen for dimension changes
    const dimensionsHandler = Dimensions.addEventListener('change', () => {
      this.checkOrientation();
    });
    
    // Initial check
    this.checkOrientation();
    
    // Return cleanup function
    return () => {
      dimensionsHandler.remove();
      if (this.controlsTimer) {
        clearTimeout(this.controlsTimer);
      }
    };
  }
}

// Custom hook to use ViewScreenController
export const useViewScreenController = (
  model: ViewScreenModel, 
  updateView: () => void, 
  userId?: string
) => {
  const playerRef = useRef<IVSPlayerRef>(null);
  const controllerRef = useRef<ViewScreenController | null>(null);
  
  // Initialize controller if it doesn't exist
  if (!controllerRef.current) {
    controllerRef.current = new ViewScreenController(model, updateView);
  }
  
  const controller = controllerRef.current;
  
  // Perform initial setup
  useEffect(() => {
    // Set player ref
    controller.setPlayerRef(playerRef);
    
    // Fetch stream data
    controller.fetchStreamData(userId);
    
    // Start viewer count updater
    const viewerInterval = controller.startViewerCountUpdater();
    
    // Setup orientation listener
    const cleanupOrientation = controller.setupOrientationListener();
    
    // Cleanup
    return () => {
      clearInterval(viewerInterval);
      cleanupOrientation();
      controller.cleanup(); // Clean up the Firestore listener
    };
  }, [userId, controller]);
  
  return {
    controller,
    playerRef
  };
}; 
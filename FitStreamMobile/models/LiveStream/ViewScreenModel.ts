import { useState } from 'react';
import { UserModel } from '../UserModel';

export interface Comment {
  id: string;
  username: string;
  text: string;
  avatar?: string;
}

export interface IViewScreenModel {
  streamUrl: string | null;
  channelId: string | null;
  isPlaying: boolean;
  isMuted: boolean;
  isLoading: boolean;
  error: string | null;
  streamerName: string;
  viewerCount: number;
  streamTitle: string;
  controlsVisible: boolean;
  isLandscape: boolean;
  comments: Comment[];
  likeCount: number;
  cryEmojiCount: number;
  laughEmojiCount: number;
  shockEmojiCount: number;
  commentInputText: string;
  streamerUser: UserModel | null;
  isLive: boolean;
  isTipDialogVisible: boolean;
  tipAmount: number;
}

export class ViewScreenModel {
  streamUrl: string | null = null;
  channelId: string | null = null;
  isPlaying: boolean = true;
  isMuted: boolean = false;
  isLoading: boolean = true;
  error: string | null = null;
  streamerName: string = '';
  viewerCount: number = 0;
  cryEmojiCount: number = 0;
  laughEmojiCount: number = 0;
  shockEmojiCount: number = 0;
  streamTitle: string = 'Live Workout Session';
  controlsVisible: boolean = true;
  isLandscape: boolean = false;
  comments: Comment[] = [];
  likeCount: number = 0;
  commentInputText: string = '';
  streamerUser: UserModel | null = null;
  isLive: boolean = false;
  isTipDialogVisible: boolean = false;
  tipAmount: number = 0;
  

  constructor() {
    // Initialize with random viewer count
    this.viewerCount = Math.floor(Math.random() * 100) + 1;
    
    // Initialize with some sample comments
    this.comments = [
      {
        id: '1',
        username: 'Welcome',
        text: 'Welcome to the live workout session!',
      },
    ];
  }

  setStreamUrl(url: string | null): void {
    this.streamUrl = url;
  }

  setChannelId(id: string | null): void {
    this.channelId = id;
  }

  setStreamerName(name: string): void {
    this.streamerName = name;
  }

  setStreamerUser(user: UserModel | null): void {
    this.streamerUser = user;
    if (user) {
      this.streamerName = user.name;
    }
  }

  setLoading(loading: boolean): void {
    this.isLoading = loading;
  }

  setError(error: string | null): void {
    this.error = error;
  }

  togglePlayPause(): void {
    this.isPlaying = !this.isPlaying;
  }

  toggleControlsVisibility(): void {
    this.controlsVisible = !this.controlsVisible;
  }

  setControlsVisibility(visible: boolean): void {
    this.controlsVisible = visible;
  }

  incrementViewerCount(delta: number = 1): void {
    this.viewerCount += delta;
    if (this.viewerCount < 0) {
      this.viewerCount = 0;
    }
  }

  setIsLandscape(isLandscape: boolean): void {
    this.isLandscape = isLandscape;
  }

  handleOrientationChange(isLandscape: boolean): void {
    this.isLandscape = isLandscape;
  }

  // Methods for comments and likes
  addComment(username: string, text: string, avatar?: string): void {
    const newComment: Comment = {
      id: Date.now().toString(),
      username,
      text,
    };
    this.comments = [...this.comments, newComment];
    this.commentInputText = ''; // Clear input after adding
  }

  setCommentInputText(text: string): void {
    this.commentInputText = text;
  }

  addLike(): void {
    this.likeCount += 1;
  }

  addEmoji(emoji: string): void {
    if (emoji === '😭') {
      this.cryEmojiCount += 1;
    } else if (emoji === '😂') {
      this.laughEmojiCount += 1;
    } else {
      this.shockEmojiCount += 1;
    }
  }

  setEmojiCount(emoji: string, count: number): void {
    if (emoji === '😭') {
      this.cryEmojiCount = count;
    } else if (emoji === '😂') {
      this.laughEmojiCount = count;
    } else {
      this.shockEmojiCount = count;
    }
  }
  
  setLikeCount(count: number): void {
    this.likeCount = count;
  }
  
  setIsLive(isLive: boolean): void {
    this.isLive = isLive;
  }

  showTipDialog(): void {
    this.isTipDialogVisible = true;
  }
  
  hideTipDialog(): void {
    this.isTipDialogVisible = false;
  }
  
  setTipAmount(amount: number): void {
    this.tipAmount = amount;
  }
}

// Custom hook to use ViewScreenModel
export const useViewScreenModel = () => {
  const [model] = useState(() => new ViewScreenModel());
  const [, setUpdateCount] = useState(0);

  // Function to force re-render when model changes
  const updateView = () => setUpdateCount(prev => prev + 1);

  return {
    model,
    updateView
  };
};
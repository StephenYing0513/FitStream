// ViewerComponents.tsx
import React, {FC} from 'react';
import {
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TouchableOpacityProps,
} from 'react-native';
import {IVSPlayerRef} from 'amazon-ivs-react-native-player';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import AppButton from '../Others/AppButton';
import {theme} from '../../style/theme';

export const Spinner = () => (
  <ActivityIndicator size="large" style={styles.spinner} />
);

export const LiveIndicator: FC<{
  viewers: number;
}> = ({viewers}) => (
  <View style={styles.liveIndicatorContainer}>
    <View style={styles.liveIndicator}>
      <View style={styles.liveDot} />
      <Text style={styles.liveText}>LIVE</Text>
    </View>
    <View style={styles.viewerCount}>
      <FontAwesome name="user" size={12} color="#ffffff" />
      <Text style={styles.viewerCountText}>{viewers}</Text>
    </View>
  </View>
);

export const ViewerControls: FC<{
  isMuted: boolean;
  isFullscreen: boolean;
  onPressMute: () => void;
  onPressFullscreen: () => void;
  onPressExit: () => void;
}> = ({
  isMuted,
  isFullscreen,
  onPressMute,
  onPressFullscreen,
  onPressExit,
}) => (
  <View style={styles.controlsContainer}>
    <TouchableOpacity style={styles.controlButton} onPress={onPressExit}>
      <Ionicons name="arrow-back" size={24} color="#ffffff" />
    </TouchableOpacity>
    
    <View style={styles.rightControls}>
      <TouchableOpacity style={styles.controlButton} onPress={onPressMute}>
        <FontAwesome
          name={isMuted ? 'volume-off' : 'volume-up'}
          size={24}
          color="#ffffff"
        />
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.controlButton} onPress={onPressFullscreen}>
        <MaterialIcons
          name={isFullscreen ? 'fullscreen-exit' : 'fullscreen'}
          size={24}
          color="#ffffff"
        />
      </TouchableOpacity>
    </View>
  </View>
);

export const ViewerActionButtons: FC<{
  onPressLike: () => void;
  onPressComment: () => void;
  onPressShare: () => void;
  likeCount: number;
  commentCount: number;
}> = ({
  onPressLike,
  onPressComment,
  onPressShare,
  likeCount,
  commentCount,
}) => (
  <View style={styles.actionButtonsContainer}>
    <TouchableOpacity style={styles.actionButton} onPress={onPressLike}>
      <FontAwesome name="heart" size={24} color="#ff4d4d" />
      <Text style={styles.actionButtonText}>{likeCount}</Text>
    </TouchableOpacity>
    
    <TouchableOpacity style={styles.actionButton} onPress={onPressComment}>
      <FontAwesome name="comment" size={24} color="#ffffff" />
      <Text style={styles.actionButtonText}>{commentCount}</Text>
    </TouchableOpacity>
    
    <TouchableOpacity style={styles.actionButton} onPress={onPressShare}>
      <FontAwesome name="share" size={24} color="#ffffff" />
    </TouchableOpacity>
  </View>
);

export const styles = StyleSheet.create({
  spinner: {
    flex: 1,
  },
  liveIndicatorContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 0, 0, 0.7)',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
  },
  liveText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 5,
  },
  viewerCount: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 10,
  },
  viewerCountText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 5,
  },
  controlsContainer: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  rightControls: {
    flexDirection: 'row',
  },
  controlButton: {
    marginLeft: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonsContainer: {
    position: 'absolute',
    right: 20,
    bottom: 100,
    alignItems: 'center',
    zIndex: 10,
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: 20,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 12,
    marginTop: 5,
  },
  playerContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  playerView: {
    flex: 1,
  },
  playerFullscreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
  },
  commentsContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '40%',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    zIndex: 15,
  },
  commentsList: {
    maxHeight: 200,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  commentAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#444',
    marginRight: 10,
  },
  commentContent: {
    flex: 1,
  },
  commentUsername: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  commentText: {
    color: '#ffffff',
    fontSize: 14,
  },
  commentInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 10,
  },
  commentTextInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  commentSendButton: {
    padding: 5,
  },
}); 
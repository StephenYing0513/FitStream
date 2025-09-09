import IVSPlayer from 'amazon-ivs-react-native-player';
import {
  StyleSheet,
  View,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  SafeAreaView,
  TextInput,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Animated,
  Easing,
} from 'react-native';
import {Button, IconButton} from 'react-native-paper';
import React, {useRef, useEffect, useState} from 'react';
import {
  useViewScreenModel,
  Comment,
} from '../../models/LiveStream/ViewScreenModel';
import {useViewScreenController} from '../../controllers/LiveStream/ViewScreenController';
import TipDialog from '../../components/LiveStream/TipDialog';
import HealthDataView from '../HealthData/HealthDataView';
import {HealthDataObservable} from '../../models/HealthData/HealthDataObservable';
import {HealthDataController} from '../../controllers/HealthData/HealthDataController';
import {MockHealthAdapter} from '../../models/HealthData/MockHealthAdapter';
import {RealtimeInteractionController} from '../../controllers/RealtimeInteraction/RealtimeInteractionController';
import {FirestoreService} from '../../models/RealtimeInteraction/Services/FirestoreService';
import {useAuth} from '../../models/AuthContext';
import {styles} from './ViewScreenStyle';
import {LikeSubscriber} from '../../models/RealtimeInteraction/Subscribers/LikeSubscriber';
import {ChatSubscriber} from '../../models/RealtimeInteraction/Subscribers/ChatSubscriber';
import {RealtimePublisher} from '../../controllers/RealtimeInteraction/RealtimePublisher';
import {EmojiSubscriber} from '../../models/RealtimeInteraction/Subscribers/EmojiSubscriber';

type ViewScreenProps = {
  route?: {
    params?: {
      userId: string;
      // sessionId?: string; // Add optional sessionId parameter
      sessionId: string;
    };
  };
  navigation?: any;
};

const CommentItem = ({comment}: {comment: Comment}) => {
  return (
    <View style={styles.commentItem}>
      <View style={styles.commentBubble}>
        <Text style={styles.commentUsername}>{comment.username}</Text>
        <Text style={styles.commentText}>{comment.text}</Text>
      </View>
    </View>
  );
};

export default function ViewScreen({route, navigation}: ViewScreenProps) {
  const {user} = useAuth();
  // Initialize the MVC pattern
  const {model, updateView} = useViewScreenModel();
  const {controller, playerRef} = useViewScreenController(
    model,
    updateView,
    route?.params?.userId,
  );
  const username = user?.displayName;

  // State to track if video is buffering/loading
  const [isVideoLoading, setIsVideoLoading] = useState(true);
  const [showStatusChange, setShowStatusChange] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const commentsPosition = useRef(new Animated.Value(0)).current;
  const statusBannerOpacity = useRef(new Animated.Value(0)).current;

  // State to track health data
  const [heartRate, setHeartRate] = useState<number | null>(null);
  const [activeEnergy, setActiveEnergy] = useState<number | null>(null);
  const commentsListRef = useRef<FlatList<Comment>>(null);
  let streamId: string | null = null;
  const unsubscribeLikesRef = useRef<(() => void) | null>(null);

  // use the publisher interface
  const chatController = useRef<RealtimePublisher | null>(null);

  // Play the video every 11 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (playerRef.current && model.isLive) {
        playerRef.current?.play();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Effect for handling changes in the live status
  useEffect(() => {
    if (model.isLive && playerRef.current) {
      // Ensure video loads when stream becomes live
      setIsVideoLoading(true);
      // Show status change notification
      setShowStatusChange(true);
      Animated.sequence([
        Animated.timing(statusBannerOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(3000),
        Animated.timing(statusBannerOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!model.isLive) {
      // Show status change notification
      // playerRef.current?.pause();
      setShowStatusChange(true);
      Animated.sequence([
        Animated.timing(statusBannerOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(3000),
        Animated.timing(statusBannerOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [model.isLive]);

  // Update logic for chat (Interaction)
  useEffect(() => {
    if (!model.streamUrl || !model.channelId) {
      return;
    }
    const channelId = model.channelId;
    const initChat = async () => {
      try {
        const chatRoomInfo = await FirestoreService.getChatRoomInfo(channelId);
        if (!chatRoomInfo) {
          console.error('No chat room info found for channel:', channelId);
          return;
        }
        streamId = await FirestoreService.getStreamIdFromChannelId(channelId);

        // removed manual like count snapshot logic; LikeSubscriber will handle it

        // use the publisher interface
        const controller = new RealtimeInteractionController(
          chatRoomInfo.chatRoomArn,
          username ?? 'Anonymous',
        );
        chatController.current = controller;

        // use the subscriber interface
        const likeSubscriber = new LikeSubscriber(
          model,
          updateView,
          streamId ?? '',
        );
        controller.subscribe(likeSubscriber);

        const chatSubscriber = new ChatSubscriber(
          model,
          updateView,
          commentsListRef,
          username ?? 'Anonymous',
        );
        controller.subscribe(chatSubscriber);

        const emojiSubscriber = new EmojiSubscriber(
          model,
          updateView,
          streamId ?? '',
        );
        controller.subscribe(emojiSubscriber);
      } catch (error) {
        console.log('Error initializing chat:', error);
      }
    };

    initChat();
    return () => {
      chatController.current?.dispose();
      unsubscribeLikesRef.current?.();
    };
  }, [model.streamUrl, model.channelId]);

  const handleSendComment = () => {
    if (!model.commentInputText.trim() || !chatController) return;

    chatController.current?.sendInteraction({
      type: 'CHAT',
      content: model.commentInputText,
      userId: username ?? 'Anonymous',
      timestamp: new Date(),
      streamId: streamId ?? '',
    });
    controller.handleAddComment();
  };

  const handleLike = async () => {
    if (!chatController.current) return;
    if (!streamId) {
      streamId = await FirestoreService.getStreamIdFromChannelId(
        model.channelId ?? '',
      );
    }

    chatController.current.sendInteraction({
      type: 'LIKE',
      content: streamId ?? '',
      userId: username ?? 'Anonymous',
      timestamp: new Date(),
      streamId: streamId ?? '',
    });
  };

  const handleSendEmoji = async (emoji: string) => {
    if (!chatController.current) return;
    if (!streamId) {
      streamId = await FirestoreService.getStreamIdFromChannelId(
        model.channelId ?? '',
      );
    }
    chatController.current.sendInteraction({
      type: 'EMOJI',
      content: emoji,
      userId: username ?? 'Anonymous',
      timestamp: new Date(),
      streamId: streamId ?? '',
    });
  };

  // Add keyboard event listeners to adjust UI when keyboard appears/disappears
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      event => {
        setKeyboardVisible(true);
        // Animate the comments to float up when keyboard appears
        Animated.timing(commentsPosition, {
          toValue: -event.endCoordinates.height + 80, // Adjust to leave some space for the input
          duration: 250,
          easing: Easing.ease,
          useNativeDriver: true,
        }).start();
      },
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
        // Animate comments back to original position
        Animated.timing(commentsPosition, {
          toValue: 0,
          duration: 250,
          easing: Easing.ease,
          useNativeDriver: true,
        }).start();
      },
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // Update logic for health data
  useEffect(() => {
    const healthDataController = new HealthDataController(
      user?.uid || '',
      user?.displayName || '',
    );
    const originalUpdate =
      healthDataController.update.bind(healthDataController);
    healthDataController.update = data => {
      originalUpdate(data);
      setHeartRate(data.heartRate);
      setActiveEnergy(data.activeCalories);
    };
    const observable = new HealthDataObservable(new MockHealthAdapter());
    observable.registerObserver(healthDataController);
    return () => {
      observable.removeObserver(healthDataController);
      observable.endFetchingHealthData();
    };
  }, []);

  // Update logic for health data
  useEffect(() => {
    const healthDataController = new HealthDataController(
      user?.uid || '',
      user?.displayName || '',
    );
    const originalUpdate =
      healthDataController.update.bind(healthDataController);
    healthDataController.update = data => {
      originalUpdate(data);
      setHeartRate(data.heartRate);
      setActiveEnergy(data.activeCalories);
    };
    const observable = new HealthDataObservable(new MockHealthAdapter());
    observable.registerObserver(healthDataController);
    return () => {
      observable.removeObserver(healthDataController);
      observable.endFetchingHealthData();
    };
  }, []);

  const handleBack = () => {
    if (navigation) {
      navigation.goBack();
    }
  };

  const focusTextInput = () => {
    inputRef.current?.focus();
  };

  // Close keyboard when tapping on the player
  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  if (model.isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading stream information...</Text>
      </SafeAreaView>
    );
  }

  if (!model.isLive) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <Text style={styles.notLiveText}>
          {model.streamerName || 'This trainer'} is not currently live.
        </Text>
        <Text style={styles.notLiveSubText}>
          You can wait for the stream to start, the page will refresh when the
          stream starts.
        </Text>
        <Button
          mode="contained"
          style={styles.retryButton}
          onPress={handleBack}>
          Go Back
        </Button>
      </SafeAreaView>
    );
  }

  if (model.error || !model.streamUrl) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>
          {model.error || 'Stream not available'}
        </Text>
        <Button
          mode="contained"
          style={styles.retryButton}
          onPress={handleBack}>
          Go Back
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {/* Status change notification banner */}
      {showStatusChange && (
        <Animated.View
          style={[styles.statusBanner, {opacity: statusBannerOpacity}]}>
          <Text style={styles.statusBannerText}>
            {model.isLive
              ? `${model.streamerName} is now live!`
              : `${model.streamerName} has ended the stream`}
          </Text>
        </Animated.View>
      )}

      {/* Header */}
      <SafeAreaView style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <IconButton icon="close" size={24} iconColor="black" />
          </TouchableOpacity>
          <View style={styles.headerProfile}>
            <Image
              source={{uri: 'https://randomuser.me/api/portraits/women/44.jpg'}}
              style={styles.profileImage}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {model.streamerName || 'Zane Active'}
              </Text>
              <Text style={styles.viewCount}>{model.viewerCount}k views</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[
              styles.followButton,
              model.streamerUser?.isFollowedByCurrentUser &&
                styles.followingButton,
            ]}
            onPress={() => controller.handleToggleFollow()}>
            <Text style={styles.followButtonText}>
              {model.streamerUser?.isFollowedByCurrentUser
                ? 'Following'
                : 'Follow'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Video Player */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={dismissKeyboard}
        style={styles.playerContainer}>
        <IVSPlayer
          ref={playerRef}
          streamUrl={model.streamUrl}
          style={styles.player}
          autoplay={true}
          muted={model.isMuted}
          onLoad={() => {
            setIsVideoLoading(false);
            console.log('onLoad');
          }}
          onLoadStart={() => {
            setIsVideoLoading(true);
            console.log('onLoadStart');
          }}
          onPlayerStateChange={(state: any) => {
            console.log('onPlayerStateChange', state);
          }}
          onData={(data: any) => {
            console.log('onData', data);
            playerRef.current?.play();
          }}
          resizeMode="aspectFill"
        />
        <HealthDataView heartRate={heartRate} activeEnergy={activeEnergy} />
        {/* Video loading indicator */}
        {isVideoLoading && (
          <View style={styles.videoLoadingContainer}>
            <ActivityIndicator size="large" color="#ffffff" />
            <Text style={styles.videoLoadingText}>Loading video stream...</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Comments Section - Animated to float when keyboard appears */}
      <KeyboardAvoidingView
        style={styles.commentsContainer}
        behavior={Platform.OS === 'ios' ? 'position' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
        <FlatList
          ref={commentsListRef}
          data={model.comments}
          keyExtractor={item => item.id}
          renderItem={({item}) => <CommentItem comment={item} />}
          style={styles.commentsList}
          contentContainerStyle={styles.commentsListContent}
        />
      </KeyboardAvoidingView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'position' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? -10 : 0}
        style={styles.keyboardAvoidView}>
        <View style={styles.bottomSecondActionRow}>
          <View style={styles.emojiButtonContainer}>
            <TouchableOpacity onPress={() => handleSendEmoji('😭')}>
              <Text style={styles.emojiButton}>😭</Text>
            </TouchableOpacity>
            <Text style={styles.likeCount}>{model.cryEmojiCount}</Text>
          </View>
          <View style={styles.emojiButtonContainer}>
            <TouchableOpacity onPress={() => handleSendEmoji('😂')}>
              <Text style={styles.emojiButton}>😂</Text>
            </TouchableOpacity>
            <Text style={styles.likeCount}>{model.laughEmojiCount}</Text>
          </View>
          <View style={styles.emojiButtonContainer}>
            <TouchableOpacity onPress={() => handleSendEmoji('😱')}>
              <Text style={styles.emojiButton}>😱</Text>
            </TouchableOpacity>
            <Text style={styles.likeCount}>{model.shockEmojiCount}</Text>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Bottom Action Row */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'position' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? -10 : 0}
        style={styles.keyboardAvoidView}>
        <View style={styles.bottomActionRow}>
          <TouchableOpacity
            style={styles.inputWrapper}
            onPress={focusTextInput}
            activeOpacity={0.9}>
            <TextInput
              ref={inputRef}
              style={styles.commentInput}
              placeholder="Add chat..."
              placeholderTextColor="#999"
              value={model.commentInputText}
              onChangeText={text => controller.handleCommentInputChange(text)}
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendComment}>
              <IconButton icon="send" size={24} iconColor="#f4801e" />
            </TouchableOpacity>
          </TouchableOpacity>

          <TouchableOpacity style={styles.likeButton} onPress={handleLike}>
            <IconButton icon="thumb-up" size={28} iconColor="#f4801e" />
            <Text style={styles.likeCount}>{model.likeCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tipButton}
            onPress={() => controller.handleShowTipDialog()}>
            <View style={styles.tipButtonInner}>
              <Text style={styles.tipText}>TIP</Text>
            </View>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Tip dialog */}
      <TipDialog
        visible={model.isTipDialogVisible}
        trainerId={model.streamerUser?.id || ''}
        trainerName={model.streamerName}
        sessionId={route?.params?.sessionId || ''}
        onClose={() => controller.handleHideTipDialog()}
        onSuccess={amount => controller.handleTipSuccess(amount)}
      />
    </View>
  );
}

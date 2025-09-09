// BroadcastView.tsx
import React, {FC, useState, useEffect, useRef} from 'react';
import {Animated, Text, StyleSheet, ActivityIndicator as RNActivityIndicator, KeyboardAvoidingView, View, TouchableOpacity} from 'react-native';
import {IVSBroadcastCameraView} from 'amazon-ivs-react-native-broadcast';
import {fetchUserChannelInfo} from '../../utils/ivsUtil';
import {SessionReadyStatus} from '../../models/LiveStream/BroadcastModel';
import {useBroadcastController} from '../../controllers/LiveStream/BroadcastController';
import {HealthDataObservable} from '../../models/HealthData/HealthDataObservable';
import {HealthDataController} from '../../controllers/HealthData/HealthDataController';
import {MockHealthAdapter} from '../../models/HealthData/MockHealthAdapter';
import HealthDataView from '../HealthData/HealthDataView';
import Header from '../../components/Header/Header';
import StreamAnalytics from '../../components/LiveStream/StreamAnalytics';

// Import the new component-based UI elements
import LiveIndicator from '../../components/LiveStream/LiveIndicator';
import TopControls from '../../components/LiveStream/TopControls';
import BottomControls from '../../components/LiveStream/BottomControls';
import CommentsView from '../../components/LiveStream/CommentsView';
import {styles} from '../../components/LiveStream/BroadcasterStyles';

import {BroadcastScreenObserver, BroadcastScreenState} from '../../components/LiveStream/Observers';
import {RealtimeInteractionController} from '../../controllers/RealtimeInteraction/RealtimeInteractionController';
import {FirestoreService} from '../../models/RealtimeInteraction/Services/FirestoreService';
import {useAuth} from '../../models/AuthContext';
import {Button, IconButton} from 'react-native-paper';
import ReactionStats from '../../components/RealtimeInteraction/Interaction';

const BroadcastView: FC = () => {
  const {user} = useAuth();
  const [heartRate, setHeartRate] = useState<number | null>(null);
  const [activeEnergy, setActiveEnergy] = useState<number | null>(null);
  const [state, setState] = useState<BroadcastScreenState>({
    readyStatus: SessionReadyStatus.None,
    isConnected: false,
    mirrored: false,
  });
  const observerRef = useRef<BroadcastScreenObserver | null>(null);

  const [streamId, setStreamId] = useState<string | null>(null);

  // Animation values
  const fullscreenAnim = useRef(new Animated.Value(0)).current;
  const titleOpacityAnim = useRef(new Animated.Value(1)).current;
  
  // Get model and controller without forcing updates
  const {model, cameraViewRef, controller, startBroadcast, stopBroadcast} =
    useBroadcastController();
    
  const chatController = useRef<RealtimeInteractionController | null>(null);

  // Set up the observer
  useEffect(() => {
    const observer = new BroadcastScreenObserver();
    observerRef.current = observer;
    
    // Initialize state with current model values
    setState(observer.getInitialState(model));
    
    // Register with the model
    observer.registerComponent(
      model,
      (newState) => setState(prev => ({...prev, ...newState}))
    );

    return () => {
      observer.unregister();
      observerRef.current = null;
    };
  }, [model]);

  // Health Data updating logic
  useEffect(() => {
    const healthDataController = new HealthDataController(user?.uid || '', user?.displayName || '');
    const baseUpdate = healthDataController.update.bind(healthDataController);
    healthDataController.update = healthData => {
      baseUpdate(healthData);
      setHeartRate(healthData.heartRate);
      setActiveEnergy(healthData.activeCalories);
    };

    const healthDataObservable = new HealthDataObservable(
      new MockHealthAdapter(),
    );
    healthDataObservable.registerObserver(healthDataController);

    return () => {
      healthDataObservable.removeObserver(healthDataController);
      healthDataObservable.endFetchingHealthData();
    };
  }, []);

  // Handle animations based on connection state
  useEffect(() => {
    if (state.isConnected) {
      // Animate to fullscreen
      Animated.parallel([
        Animated.timing(fullscreenAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: false,
        }),
        Animated.timing(titleOpacityAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      // Animate back to normal view
      Animated.parallel([
        Animated.timing(fullscreenAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: false,
        }),
        Animated.timing(titleOpacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [state.isConnected]);

  useEffect(() => {
    const initChat = async () => {
      const channelData = await fetchUserChannelInfo(user?.uid ?? '');
      const channelId = channelData.channelName.split('-').pop() ?? '';
      
      if (!channelId) {
        console.log('Missing necessary parameters, unable to initialize chat');
        return;
      }
      try {
        const chatRoomInfo = await FirestoreService.getChatRoomInfo(channelId);
        if (!chatRoomInfo) {
          console.error('No chat room info found for channel:', channelId);
          return;
        }

        const controller = new RealtimeInteractionController(
          chatRoomInfo.chatRoomArn,
          'BroadcastUser'
        );
        chatController.current = controller;

        controller.onEvent((event) => {
          if (event.type === 'CHAT') {
            model.addComment(event.userId, event.content);
          }
        });
      } catch (error) {
        console.log('Error initializing chat:', error);
      }
    };
    initChat();
    return () => {
      console.log('Cleaning up chat controller...');
      chatController.current?.dispose();
    };
  }, [user?.uid]);

  // 监听用户频道的streamId
  useEffect(() => {
    if (!user?.uid) return;
    
    console.log('Setting up streamId listener for user:', user.uid);
    
    // 监听用户频道的streamId变化
    const unsubscribeStreamIdListener = FirestoreService.listenUserChannelStreamId(
      user.uid,
      (newStreamId) => {
        console.log('Stream ID updated:', newStreamId);
        if (newStreamId) {
          setStreamId(newStreamId);
          // 更新model中的streamId
          model.streamConfig.streamId = newStreamId;
        }
      }
    );
    
    return () => {
      console.log('Cleaning up streamId listener');
      unsubscribeStreamIdListener();
    };
  }, [user?.uid, model]);

  // 实时监听交互数据
  useEffect(() => {
    if (!streamId) return;
    
    console.log('Setting up interaction listeners for streamId:', streamId);
    const setupListeners = async () => {
      try {
        const unsubscribeLikeCount = FirestoreService.listenLikeCount(streamId, (likeCount) => {
          console.log('Received like count update:', likeCount);
          model.setLikeCount(likeCount);
          setState(prev => ({
            ...prev,
            likeCount: likeCount
          }));
        });

        const unsubscribeCryEmojiCount = FirestoreService.listenEmojiCount(streamId, '😭', (cryEmojiCount) => {
          console.log('Received cry emoji count update:', cryEmojiCount);
          model.setEmojiCount('😭', cryEmojiCount);
          setState(prev => ({
            ...prev,
            cryEmojiCount: cryEmojiCount
          }));
        });

        const unsubscribeLaughEmojiCount = FirestoreService.listenEmojiCount(streamId, '😂', (laughEmojiCount) => {
          console.log('Received laugh emoji count update:', laughEmojiCount);
          model.setEmojiCount('😂', laughEmojiCount);
          setState(prev => ({
            ...prev,
            laughEmojiCount: laughEmojiCount
          }));
        });

        const unsubscribeShockEmojiCount = FirestoreService.listenEmojiCount(streamId, '😱', (shockEmojiCount) => {
          console.log('Received shock emoji count update:', shockEmojiCount);
          model.setEmojiCount('😱', shockEmojiCount);
          setState(prev => ({
            ...prev,
            shockEmojiCount: shockEmojiCount
          }));
        });

        return () => {
          unsubscribeLikeCount && unsubscribeLikeCount();
          unsubscribeCryEmojiCount && unsubscribeCryEmojiCount();
          unsubscribeLaughEmojiCount && unsubscribeLaughEmojiCount();
          unsubscribeShockEmojiCount && unsubscribeShockEmojiCount();
        };
      } catch (error) {
        console.log('Error setting up interaction listeners:', error);
      }
    };

    const cleanupPromise = setupListeners();

    return () => {
      cleanupPromise.then(cleanup => {
        if (typeof cleanup === 'function') {
          cleanup();
        }
      });
    };
  }, [streamId, model]);

  // Calculate animated styles
  const containerStyle = {
    ...styles.broadcastContainer,
    paddingTop: fullscreenAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 0],
    }),
  };

  const cameraViewWrapperStyle = {
    ...styles.cameraViewWrapper,
    flex: fullscreenAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [8, 12],
    }),
    borderRadius: fullscreenAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [30, 0],
    }),
    width: fullscreenAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['95%', '100%'],
    }),
  };

  const titleContainerStyle = {
    ...styles.broadcastTitleContainer,
    opacity: titleOpacityAnim,
  };

  const showHeader = !state.isConnected;

  return (
    <>
      {showHeader && <Header />}

      <Animated.View style={containerStyle}>
        <Animated.View style={titleContainerStyle}>
          <Text style={styles.broadcastTitle}>Start a live workout</Text>
        </Animated.View>
        <Animated.View style={cameraViewWrapperStyle}>
          <IVSBroadcastCameraView
            ref={cameraViewRef}
            style={state.isConnected ? styles.cameraViewFullscreen : styles.cameraView}
            rtmpsUrl={model.streamConfig.rtmpsUrl}
            streamKey={model.streamConfig.streamKey}
            // Suppress warnings about types
            // @ts-ignore
            videoConfig={model.streamConfig.videoConfig}
            audioConfig={model.streamConfig.audioConfig}
            isMuted={model.isMuted}
            isCameraPreviewMirrored={model.isMirrored}
            isCameraPreviewOff={model.isCameraOff}
            cameraPosition={model.cameraPosition}
            cameraPreviewAspectMode={model.aspectMode}
            onError={controller.handleError}
            onBroadcastError={controller.handleBroadcastError}
            onIsBroadcastReady={controller.handleIsBroadcastReady}
            onBroadcastAudioStats={controller.handleBroadcastAudioStats}
            onBroadcastStateChanged={controller.handleBroadcastStateChanged}
            onTransmissionStatisticsChanged={
              controller.handleTransmissionStatisticsChanged
            }
            onMediaServicesWereLost={controller.handleMediaServicesWereLost}
            onMediaServicesWereReset={controller.handleMediaServicesWereReset}
            onAudioSessionInterrupted={controller.handleAudioSessionInterrupted}
            onAudioSessionResumed={controller.handleAudioSessionResumed}
          />
          
          {/* Independent component with its own observer */}
          <LiveIndicator broadcastModel={model} />
          
          <HealthDataView heartRate={heartRate} activeEnergy={activeEnergy} />
          
          {/* Independent component with its own observer */}
          <CommentsView broadcastModel={model} />

          <ReactionStats
            cryEmojiCount={model.cryEmojiCount}
            laughEmojiCount={model.laughEmojiCount}
            shockEmojiCount={model.shockEmojiCount}
            likeCount={model.likeCount}
          />

          {/* Independent component with its own observer */}
          <StreamAnalytics broadcastModel={model} />
        </Animated.View>
        
        {state.readyStatus === SessionReadyStatus.None ? (
          <RNActivityIndicator size="large" style={styles.spinner} />
        ) : (
          state.readyStatus === SessionReadyStatus.Ready && (
            <>
              {/* Independent component with its own observer */}
              <TopControls
                broadcastModel={model}
                onPressMute={controller.toggleMute}
                onPressToggleCamera={controller.toggleCameraOff}
                onPressSwapCamera={controller.toggleCameraPosition}
              />

              {/* Independent component with its own observer */}
              <BottomControls
                broadcastModel={model}
                onPressStart={startBroadcast}
                onPressStop={stopBroadcast}
              />
            </>
          )
        )}
      </Animated.View>
    </>
  );
};

export default BroadcastView;

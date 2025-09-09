import React, {FC, useState, useEffect, useRef} from 'react';
import {View, TouchableOpacity} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';
import Feather from 'react-native-vector-icons/Feather';
import {BroadcastModel} from '../../models/LiveStream/BroadcastModel';
import {styles} from './BroadcasterStyles';
import {TopControlsObserver, TopControlsState} from './Observers';

interface TopControlsProps {
  broadcastModel: BroadcastModel;
  onPressMute: () => void;
  onPressToggleCamera: () => void;
  onPressSwapCamera: () => void;
}

const TopControls: FC<TopControlsProps> = ({
  broadcastModel,
  onPressMute,
  onPressToggleCamera,
  onPressSwapCamera,
}) => {
  const [state, setState] = useState<TopControlsState>({
    isMuted: broadcastModel.isMuted,
    isCameraOff: broadcastModel.isCameraOff
  });
  const observerRef = useRef<TopControlsObserver | null>(null);

  // Set up the observer
  useEffect(() => {
    const observer = new TopControlsObserver();
    observerRef.current = observer;
    
    // Initialize state with current model values
    setState(observer.getInitialState(broadcastModel));
    
    // Register with the model
    observer.registerComponent(
      broadcastModel,
      (newState) => setState(prev => ({...prev, ...newState}))
    );

    return () => {
      observer.unregister();
      observerRef.current = null;
    };
  }, [broadcastModel]);

  return (
    <View style={styles.middleContainer}>
      <View style={styles.iconButtonContainer}>
        <TouchableOpacity style={styles.iconButton} onPress={onPressMute}>
          <FontAwesome
            name={state.isMuted ? 'microphone-slash' : 'microphone'}
            size={32}
            color={state.isMuted ? 'red' : 'gray'}
          />
        </TouchableOpacity>
        {/* <TouchableOpacity style={styles.iconButton} onPress={onPressToggleCamera}>
          <Feather name={state.isCameraOff ? "camera-off" : "camera"} size={32} color={state.isCameraOff ? "red" : "gray"} />
        </TouchableOpacity> */}
        <TouchableOpacity style={styles.iconButton} onPress={onPressSwapCamera}>
          <FontAwesome6 name="camera-rotate" size={32} color="gray" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default TopControls; 
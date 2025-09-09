import React, {FC, useState, useEffect, useRef} from 'react';
import {View, ActivityIndicator} from 'react-native';
import {BroadcastModel} from '../../models/LiveStream/BroadcastModel';
import AppButton from '../Others/AppButton';
import {styles} from './BroadcasterStyles';
import {BottomControlsObserver, BottomControlsState} from './Observers';

interface BottomControlsProps {
  broadcastModel: BroadcastModel;
  onPressStart: () => void;
  onPressStop: () => void;
}

const Spinner = () => (
  <ActivityIndicator size="large" style={styles.spinner} />
);

const BottomControls: FC<BottomControlsProps> = ({
  broadcastModel,
  onPressStart,
  onPressStop,
}) => {
  const [state, setState] = useState<BottomControlsState>({
    isConnected: broadcastModel.isConnected,
    isConnecting: broadcastModel.isConnecting
  });
  const observerRef = useRef<BottomControlsObserver | null>(null);

  // Set up the observer
  useEffect(() => {
    const observer = new BottomControlsObserver();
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
      {state.isConnected && (
        <AppButton
          title="Stop Live"
          onPress={onPressStop}
          style={{backgroundColor: 'red'}}
        />
      )}
      {!state.isConnected && !state.isConnecting && (
        <AppButton title="Start Live" onPress={onPressStart} />
      )}
      {state.isConnecting && <Spinner />}
    </View>
  );
};

export default BottomControls; 
import React, {FC, useState, useEffect, useRef} from 'react';
import {View, Text} from 'react-native';
import {BroadcastModel} from '../../models/LiveStream/BroadcastModel';
import {styles as broadcasterStyles} from './BroadcasterStyles';
import {LiveIndicatorObserver, LiveIndicatorState} from './Observers';

interface LiveIndicatorProps {
  broadcastModel: BroadcastModel;
}

const LiveIndicator: FC<LiveIndicatorProps> = ({broadcastModel}) => {
  const [liveTime, setLiveTime] = useState(0);
  const [state, setState] = useState<LiveIndicatorState>({
    isConnected: broadcastModel.isConnected
  });
  const [liveTimerInterval, setLiveTimerInterval] = useState<NodeJS.Timeout | null>(null);
  const observerRef = useRef<LiveIndicatorObserver | null>(null);

  // Format the live time as MM:SS
  const formatLiveTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Set up the observer
  useEffect(() => {
    const observer = new LiveIndicatorObserver();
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

  // Handle live timer
  useEffect(() => {
    if (state.isConnected) {
      // Start timer when broadcast begins
      setLiveTime(0);
      const interval = setInterval(() => {
        setLiveTime(prevTime => prevTime + 1);
      }, 1000);
      setLiveTimerInterval(interval);
    } else {
      // Clear timer when broadcast ends
      if (liveTimerInterval) {
        clearInterval(liveTimerInterval);
        setLiveTimerInterval(null);
      }
    }

    return () => {
      if (liveTimerInterval) {
        clearInterval(liveTimerInterval);
      }
    };
  }, [state.isConnected]);

  if (!state.isConnected) {
    return null;
  }

  return (
    <View style={broadcasterStyles.liveIndicatorContainer}>
      <View style={broadcasterStyles.liveIndicator}>
        <View style={broadcasterStyles.liveDot} />
        <Text style={broadcasterStyles.liveText}>LIVE</Text>
      </View>
      <Text style={broadcasterStyles.liveTimer}>{formatLiveTime(liveTime)}</Text>
    </View>
  );
};

export default LiveIndicator; 
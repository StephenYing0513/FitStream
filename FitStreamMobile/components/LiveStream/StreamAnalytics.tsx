import React, {useState, useEffect, useRef} from 'react';
import {View, Text, StyleSheet, Platform, TouchableOpacity, Animated} from 'react-native';
import {BroadcastModel} from '../../models/LiveStream/BroadcastModel';
import {StreamAnalyticsObserver, StreamAnalyticsState} from './Observers';

interface StreamAnalyticsProps {
  broadcastModel: BroadcastModel;
}

/**
 * React component that renders the stream analytics
 */
const StreamAnalytics: React.FC<StreamAnalyticsProps> = ({broadcastModel}) => {
  const [state, setState] = useState<StreamAnalyticsState>({
    networkHealth: '',
    broadcastQuality: '',
    audioRms: 0,
    audioPeak: 0,
    isConnected: broadcastModel.isConnected
  });
  const [isCollapsed, setIsCollapsed] = useState(false);
  const observerRef = useRef<StreamAnalyticsObserver | null>(null);
  
  // Animation values
  const contentHeight = useRef(new Animated.Value(1)).current;
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const arrowRotation = useRef(new Animated.Value(0)).current;

  // Set up the observer
  useEffect(() => {
    const observer = new StreamAnalyticsObserver();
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

  // Handle collapse/expand animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(contentHeight, {
        toValue: isCollapsed ? 0 : 1,
        duration: 300,
        useNativeDriver: false,
      }),
      Animated.timing(contentOpacity, {
        toValue: isCollapsed ? 0 : 1,
        duration: 200,
        useNativeDriver: false,
      }),
      Animated.timing(arrowRotation, {
        toValue: isCollapsed ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, [isCollapsed]);

  // Don't render if not connected or no data available
  if (!state.isConnected || (!state.networkHealth && !state.broadcastQuality)) {
    return null;
  }

  // Toggle collapsed state
  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  // Format values for display
  const formatNetworkHealth = (health: string) => {
    switch (health) {
      case 'EXCELLENT':
        return '● Excellent';
      case 'GOOD':
        return '● Good';
      case 'AVERAGE':
        return '● Average';
      case 'BAD':
        return '● Poor';
      default:
        return `● ${health}`;
    }
  };

  const formatQuality = (quality: string) => {
    switch (quality) {
      case 'EXCELLENT':
        return '● Excellent';
      case 'GOOD':
        return '● Good';
      case 'AVERAGE':
        return '● Average';
      case 'BAD':
        return '● Poor';
      default:
        return `● ${quality}`;
    }
  };

  // Audio level as percentage for visualization
  const audioLevel = Math.min(Math.floor((state.audioRms / 100) * 100), 100);
  
  // Calculate arrow rotation for animation
  const rotateZ = arrowRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  // Calculate content height for animation
  const maxHeight = contentHeight.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 80],
  });

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.header} 
        onPress={toggleCollapse}
        activeOpacity={0.7}
      >
        <Text style={styles.title}>Stream Analytics</Text>
        <Animated.View style={[styles.arrow, { transform: [{ rotateZ }] }]}>
          <Text style={styles.arrowText}>▼</Text>
        </Animated.View>
      </TouchableOpacity>
      
      <Animated.View 
        style={[
          styles.content, 
          { 
            height: maxHeight,
            opacity: contentOpacity,
            overflow: 'hidden'
          }
        ]}
      >
        <View style={styles.row}>
          <Text style={styles.label}>Network:</Text>
          <Text style={[
            styles.value, 
            {color: getColorForStatus(state.networkHealth)}
          ]}>
            {formatNetworkHealth(state.networkHealth)}
          </Text>
        </View>
        
        <View style={styles.row}>
          <Text style={styles.label}>Quality:</Text>
          <Text style={[
            styles.value,
            {color: getColorForStatus(state.broadcastQuality)}
          ]}>
            {formatQuality(state.broadcastQuality)}
          </Text>
        </View>
        
        <View style={styles.row}>
          <Text style={styles.label}>Audio:</Text>
          <View style={styles.audioMeterContainer}>
            <View 
              style={[
                styles.audioMeterFill, 
                {width: `${audioLevel}%`},
                getAudioLevelStyle(audioLevel)
              ]} 
            />
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

// Helper functions
const getColorForStatus = (status: string) => {
  switch (status) {
    case 'EXCELLENT':
      return '#4CAF50';
    case 'GOOD':
      return '#8BC34A';
    case 'AVERAGE':
      return '#FFC107';
    case 'BAD':
      return '#F44336';
    default:
      return '#9E9E9E';
  }
};

const getAudioLevelStyle = (level: number) => {
  
  // Calculate color based on level using interpolation
  // Green (low) -> Yellow (medium) -> Red (high)
  const normalizedLevel = Math.min(100, Math.max(0, Math.abs(level)));
  
  let r, g, b;
  
  if (normalizedLevel <= 50) {
    // Interpolate from green to yellow (0-50%)
    const ratio = normalizedLevel / 50;
    r = Math.round(76 + (255 - 76) * ratio);
    g = Math.round(175 + (193 - 175) * ratio);
    b = Math.round(80 + (7 - 80) * ratio);
  } else {
    // Interpolate from yellow to red (50-100%)
    const ratio = (normalizedLevel - 50) / 50;
    r = Math.round(255 + (244 - 255) * ratio);
    g = Math.round(193 - (193 - 67) * ratio);
    b = Math.round(7 + (54 - 7) * ratio);
  }
  
  return {backgroundColor: `rgb(${r}, ${g}, ${b})`};
};

// Styles
const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 12,
    margin: 10,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  arrow: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    color: 'white',
    fontSize: 12,
  },
  content: {
    // Content will be animated
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    color: '#CCC',
    width: 70,
  },
  value: {
    fontSize: 14,
    fontWeight: '500',
    flexShrink: 1,
  },
  audioMeterContainer: {
    flex: 1,
    height: 10,
    backgroundColor: '#333',
    borderRadius: 5,
    overflow: 'hidden',
  },
  audioMeterFill: {
    height: '100%',
    borderRadius: 5,
  },
});

export default StreamAnalytics; 
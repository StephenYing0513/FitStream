// LiveStreamCommon.tsx
import React, {FC} from 'react';
import {
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {theme} from '../../style/theme';

// Common components used by both broadcaster and viewer
export const Spinner = () => (
  <ActivityIndicator size="large" style={commonStyles.spinner} />
);

export const LiveDot: FC = () => (
  <View style={commonStyles.liveDot} />
);

// Common styles that can be used by both broadcaster and viewer components
export const commonStyles = StyleSheet.create({
  spinner: {
    flex: 1,
  },
  liveIndicatorBase: {
    position: 'absolute',
    zIndex: 10,
  },
  liveStatusBase: {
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
  liveTextBase: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 5,
  },
  fullscreenBase: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  flexFullContainer: {
    flex: 1,
  },
}); 
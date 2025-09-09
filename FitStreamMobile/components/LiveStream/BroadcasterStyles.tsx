// BroadcasterComponents.tsx
import {
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TouchableOpacityProps,
} from 'react-native';
import {theme} from '../../style/theme';

// export const Spinner = () => (
//   <ActivityIndicator size="large" style={styles.spinner} />
// );

// Export styles for reuse in individual components
export const styles = StyleSheet.create({
  likeCount: {
    marginLeft: -5,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#f4801e',
  },


  bottomSecondActionRow: {
    position: 'absolute',
    bottom: 140,
    right: 15,
    flexDirection: 'column',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 3,
    zIndex: 100,
  },

  emojiButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 5,
  },

  emojiButton: {
    fontSize: 28,
    marginRight: 10,
  },
  

  spinner: {
    flex: 1,
  },
  topContainer: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topButtonContainer: {
    marginBottom: 16,
    flexDirection: 'row',
  },
  middleContainer: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  liveText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 5,
  },
  liveIndicatorContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    flexDirection: 'column',
    alignItems: 'flex-start',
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
  liveTimer: {
    color: '#ffffff',
    fontWeight: 'bold',
    marginTop: 4,
    fontSize: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 1,
  },
  cameraView: {
    height: '140%',
    width: '100%',
  },
  cameraViewFullscreen: {
    height: '110%',
    width: '100%',
  },
  primaryContainer: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  iconButtonContainer: {
    flexDirection: 'row',
    width: '30%',
    alignContent: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  iconButton: {
    flex: 1,
    padding: 10,
    textAlign: 'center',
  },
  cameraViewWrapper: {
    flex: 8,
    borderRadius: 30,
    width: '95%',
    overflow: 'hidden',
  },
  broadcastContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    height: '100%',
    paddingBottom: 30,
  },
  broadcastTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  broadcastTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
}); 
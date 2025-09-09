import React, { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Button, Card } from 'react-native-paper';
import { useLiveChannelsModel, ChannelData } from '../models/LiveStream/LiveChannelsModel';
import { useLiveChannelsController } from '../controllers/LiveStream/LiveChannelsController';

// Import all images statically
const profileImages = {
  img1: require('../public/assets/livestream/1.jpg'),
  img2: require('../public/assets/livestream/2.webp'),
  img3: require('../public/assets/livestream/3.jpg'),
  img4: require('../public/assets/livestream/4.jpg'),
  img5: require('../public/assets/livestream/5.jpg'),
};

// Define the key type for our images object
type ImageKey = keyof typeof profileImages;

interface HomeScreenProps {
  navigation: {
    navigate: (screen: string, params?: any) => void;
  };
}

// Helper function to get a consistent image for a channel based on its ID
const getChannelImage = (channelId: string) => {
  // Use the hash of the channel ID to consistently map to an image
  const hash = channelId.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  
  // Map the hash to one of the 5 available images (1-5)
  const imageNumber = Math.abs(hash % 5) + 1;
  
  // Create the key in a type-safe way
  const key = `img${imageNumber}` as ImageKey;
  
  // Return the corresponding image from our imported set
  return profileImages[key];
};

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  // Initialize the MVC pattern
  const { model, updateView } = useLiveChannelsModel();
  const { controller } = useLiveChannelsController(model, updateView);

  // Filter to only show live channels
  const liveChannels = useMemo(() => {
    return model.liveChannels.filter(channel => channel.live);
  }, [model.liveChannels]);

  // Handler to navigate to the view screen for a channel
  const handleViewChannel = (userId: string) => {
    navigation.navigate('View', { userId });
  };

  // Handler to navigate to the test page (original home screen content)
  const navigateToTestPage = () => {
    navigation.navigate('TestPage');
  };

  // Render a single channel item
  const renderChannelItem = ({ item }: { item: ChannelData }) => {
    const userName = item.user?.name || 'Unknown Trainer';
    
    return (
      <Card style={styles.channelCard}>
        {/* Upper part: Profile image */}
        <Image 
          source={getChannelImage(item.id)}
          style={styles.channelImage}
          resizeMode="cover"
        />
        
        {/* Lower part: Username and button */}
        <View style={styles.channelFooter}>
          <Text style={styles.channelName}>{userName}</Text>
          <Button 
            mode="contained" 
            onPress={() => handleViewChannel(item.userId)}
            style={styles.joinButton}
          >
            Join Stream
          </Button>
        </View>
      </Card>
    );
  };

  // Loading state
  if (model.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#f4801e" />
        <Text style={styles.loadingText}>Loading live channels...</Text>
      </View>
    );
  }

  // Error state
  if (model.error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{model.error}</Text>
        <Button mode="contained" onPress={() => controller.fetchAllChannels()}>
          Retry
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sectionTitle}>Live Channels</Text>
        {/* <TouchableOpacity onPress={navigateToTestPage}>
          <Text style={styles.testPageLink}>Go to Test Page</Text>
        </TouchableOpacity> */}
      </View>

      {liveChannels.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Image
            source={profileImages.img3}
            style={styles.emptyStateImage}
            resizeMode="contain"
          />
          <Text style={styles.emptyText}>No Live Streams Right Now</Text>
          <Text style={styles.emptySubText}>
            Our trainers are taking a break. Please check back later for live workout sessions.
          </Text>
          <Button 
            mode="contained" 
            style={styles.browseButton}
            onPress={() => controller.fetchAllChannels()}
          >
            Refresh
          </Button>
        </View>
      ) : (
        <FlatList
          data={liveChannels}
          keyExtractor={item => item.id}
          renderItem={renderChannelItem}
          contentContainerStyle={styles.channelsList}
          // numColumns={1}
        />
      )}
      <View style={styles.broadcastButtonContainer}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('Broadcast')}
          style={styles.broadcastButton}
          labelStyle={styles.broadcastButtonLabel}
        >
          Broadcast Now!
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '600',
  },
  testPageLink: {
    color: '#f4801e',
    fontWeight: '500',
  },
  channelsList: {
    flexDirection: 'column',
    padding: 8,
  },
  channelCard: {
    flex: 1,
    margin: 8,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
  },
  channelImage: {
    width: '100%',
    height: 160,
  },
  channelFooter: {
    padding: 12,
  },
  channelName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  joinButton: {
    backgroundColor: '#f4801e',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#333',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#ff3b30',
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyContainer: {
    flex: 0.7,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    // marginBottom: 200,
  },
  emptyStateImage: {
    width: 200,
    height: 200,
    marginBottom: 24,
    borderRadius: 100,
    opacity: 0.8,
  },
  emptyText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  emptySubText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  browseButton: {
    backgroundColor: '#f4801e',
    paddingHorizontal: 20,
  },
  broadcastButtonContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  broadcastButton: {
    backgroundColor: '#f4801e',
    width: '90%',
    paddingVertical: 8,
  },
  broadcastButtonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
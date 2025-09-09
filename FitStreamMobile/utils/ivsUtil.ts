import firestore from '@react-native-firebase/firestore';
import { apiConfig } from './api.config';
/**
 * Fetches IVS channel information for a specific user
 * @param userId The user ID to fetch channel information for
 * @returns Promise with channel data including playbackUrl
 */
export const fetchUserChannelInfo = async (userId: string) => {
  try {
    // Query Firestore for the user's channel document
    console.log('userId', userId);
    const channelDoc = await firestore()
      .collection('channels')
      .where('userId', '==', userId)
      .limit(1)
      .get();

    if (channelDoc.empty) {
      throw new Error('No channel found for this user');
    }

    // Return the channel data
    return channelDoc.docs[0].data();
  } catch (error) {
    // console.error('Error fetching channel info:', error);
    throw error;
  }
};

/**
 * Helper function to create a new IVS channel
 * @param token Authentication token
 * @returns Promise with the created channel data
 */
export const createChannel = async (token: string) => {
  try {
    const response = await fetch(`${apiConfig.backendUrl}/createChannel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Server responded with status: ${response.status}`);
    }

    const result = await response.json();
    
    if (!result.data) {
      throw new Error('Invalid response from server');
    }

    return result.data;
  } catch (error) {
    console.error('Error creating channel:', error);
    throw error;
  }
}; 
import channelService from '../services/channelService.js';

export const createChannel = async (req, res) => {
  try {
    const userId = req.user.uid;
    // console.log('user', req.user);
    // Get existing channel or create a new one
    const channelData = await channelService.getOrCreateChannel(userId);
    // console.log('channelData', channelData);
    return res.status(200).json({
      success: true,
      data: channelData
    });
  } catch (error) {
    console.error('Error creating channel:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create or retrieve channel'
    });
  }
}; 
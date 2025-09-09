import channelDAO from '../daos/channelDAO.js';
import { createIVSChannel, createIVSChatRoom } from '../utils/IVSClient.js';

class ChannelService {
  async getOrCreateChannel(userId) {
    try {
      
      // Check if user already has a channel
      const existingChannel = await channelDAO.getChannelByUserId(userId);
      
      if (existingChannel) {
        
        if (!existingChannel.chatRoomId || !existingChannel.chatRoomArn) {
          try {
  
            const chatRoomName = `chat-${existingChannel.channelName}`;
            const chatRoom = await createIVSChatRoom(chatRoomName);
            
            const updatedChannel = {
              ...existingChannel,
              chatRoomId: chatRoom.id,
              chatRoomArn: chatRoom.arn,
              updatedAt: new Date().toISOString()
            };
            
            await channelDAO.saveChannel(userId, updatedChannel);
            console.log('Successfully added a chat room to the existing channel:', chatRoom.id);
            
            return updatedChannel;
          } catch (chatError) {
            console.log('Failed to create a chat room for the existing channel.:', chatError);
            return existingChannel;
          }
        }
        
        return existingChannel;
      }
      
      // Create new channel if none exists
      console.log('User has no channel, create a new channel');
      const channelName = `user-channel-${userId}`;
      
      const ivsChannel = await createIVSChannel(channelName);
      console.log('IVS channel creation successful:', JSON.stringify(ivsChannel, null, 2));
      
      const chatRoomName = `chat-${channelName}`;
      const chatRoom = await createIVSChatRoom(chatRoomName);
      console.log('IVS chat room created successfully:', JSON.stringify(chatRoom, null, 2));
      
      const channelData = {
        userId,
        channelName,
        rtmpEndpoint: `${ivsChannel.ingestEndpoint}/app`,
        streamKey: ivsChannel.streamKey,
        playbackUrl: ivsChannel.playbackUrl,
        arn: ivsChannel.arn,
        chatRoomId: chatRoom.id,
        chatRoomArn: chatRoom.arn,
        createdAt: new Date().toISOString()
      };
      
      const savedChannel = await channelDAO.saveChannel(userId, channelData);
      
      return savedChannel;
    } catch (error) {
      console.log('Channel service error', error);
      throw error;
    }
  }
}

export default new ChannelService(); 
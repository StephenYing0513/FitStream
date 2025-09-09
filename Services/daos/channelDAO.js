import db from '../database/firestore.js';

class ChannelDAO {
  constructor() {
    this.channelsCollection = db.collection('channels');
  }

  async getChannelByUserId(userId) {
    try {
      console.log(`正在获取用户频道, userId: ${userId}`);
      const channelDoc = await this.channelsCollection.doc(userId).get();
      if (channelDoc.exists) {
        const data = channelDoc.data();
        console.log(`找到用户频道数据:`, {
          channelName: data.channelName,
          hasChatRoomId: !!data.chatRoomId,
          hasChatRoomArn: !!data.chatRoomArn
        });
        return data;
      }
      console.log(`未找到用户频道, userId: ${userId}`);
      return null;
    } catch (error) {
      console.error('获取频道时出错:', error);
      throw error;
    }
  }

  async saveChannel(userId, channelData) {
    try {
      console.log(`正在保存频道数据, userId: ${userId}, 数据:`, {
        channelName: channelData.channelName,
        chatRoomId: channelData.chatRoomId,
        chatRoomArn: channelData.chatRoomArn
      });
      await this.channelsCollection.doc(userId).set(channelData, { merge: true });
      console.log(`频道数据保存成功, userId: ${userId}`);
      return channelData;
    } catch (error) {
      console.error('保存频道时出错:', error);
      throw error;
    }
  }
}

export default new ChannelDAO();
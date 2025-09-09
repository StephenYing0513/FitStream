import { CloudPubSubService } from '../CloudPubSubService';
import { InteractionEvent } from '../InteractionEvent';
import firestore from '@react-native-firebase/firestore';

/**
 * 
 * This file contains the implementation of the FirestoreService class.
 * 
 * The FirestoreService class is used to publish and subscribe to events in the firestore database.
 * 
 * The FirestoreService class is used to update the like count and emoji count in the firestore database.
 * 
 * The FirestoreService class is used to get the chat room info from the firestore database.
 * 
 */
export class FirestoreService implements CloudPubSubService {
  
  async publishEvent(e: InteractionEvent) {
    if (e.type === 'LIKE') {
      await FirestoreService.updateLikeCount(e.streamId, 1);
    } else if (e.type === 'EMOJI') {
      await FirestoreService.updateEmojiCount(e.streamId, e.content, 1);
    }
  }

  onEvent(cb: (e: InteractionEvent) => void) {
  }

  // get channel by channelId
  static async getChatRoomInfo(channelId: string): Promise<{chatRoomId: string, chatRoomArn: string} | null> {
    try {
      const channelDoc = await firestore()
        .collection('channels')
        .doc(channelId)
        .get();

      if (!channelDoc.exists) {
        return null;
      }

      const data = channelDoc.data();
      
      if (!data?.chatRoomId || !data?.chatRoomArn) {
        console.log('Chat room information does not exist.');
        return null;
      }
      
      return {
        chatRoomId: data.chatRoomId,
        chatRoomArn: data.chatRoomArn
      };
    } catch (error) {
      console.log('Error retrieving chat room information:', error);
      return null;
    }
  }

  static async updateLikeCount(streamId: string, increment: number) {
    const sessionRef = firestore().collection('broadcastSessions').doc(streamId);
    await sessionRef.update({
      likeCount: firestore.FieldValue.increment(increment),
    });
  }

  static async updateEmojiCount(streamId: string, emoji: string, increment: number) {
    const sessionRef = firestore().collection('broadcastSessions').doc(streamId);
    await sessionRef.update({
      [emoji]: firestore.FieldValue.increment(increment),
    });
  }

  static async getStreamIdFromChannelId(channelId: string): Promise<string | null> {
    try {
      const channelDoc = await firestore()
        .collection('channels')
        .doc(channelId)
        .get();
      
      const data = channelDoc.data();
      return data?.streamId || null;
    } catch (error) {
      console.log('Error obtaining streamId', error);
      return null;
    }
  }

  static listenLikeCount(
    streamId: string,
    onChange: (count: number) => void
  ): () => void {
    console.log("streamId", streamId);
    console.log(`Setting up likeCount listener for streamId: ${streamId}`);
    return firestore()
      .collection('broadcastSessions')
      .doc(streamId)
      .onSnapshot(
        snap => {
          if (!snap.exists) {
            console.log(`No document exists for streamId: ${streamId}`);
            return;
          }
          const count = snap.data()?.likeCount;
          console.log(`Received likeCount update: ${count}`);
          if (typeof count === 'number') {
            onChange(count);
          }
        },
        error => {
          console.error(`Error listening to likeCount: ${error}`);
        }
      );
  }

  static listenEmojiCount(
    streamId: string,
    emoji: string,
    onChange: (count: number) => void
  ): () => void {
    console.log(`Setting up ${emoji} count listener for streamId: ${streamId}`);
    return firestore()
      .collection('broadcastSessions')
      .doc(streamId)
      .onSnapshot(
        snap => {
          if (!snap.exists) {
            console.log(`No document exists for streamId: ${streamId}`);
            return;
          }
          const count = (snap.data() as any)[emoji];
          console.log(`Received ${emoji} count update: ${count}`);
          if (typeof count === 'number') {
            onChange(count);
          }
        },
        error => {
          console.error(`Error listening to ${emoji} count: ${error}`);
        }
      );
  }

  /**
   * 监听用户频道的streamId变化
   * @param userId 用户ID
   * @param onChange 当streamId变化时的回调函数
   * @returns 取消监听的函数
   */
  static listenUserChannelStreamId(
    userId: string,
    onChange: (streamId: string | null) => void
  ): () => void {
    console.log(`Setting up streamId listener for userId: ${userId}`);
    return firestore()
      .collection('channels')
      .doc(userId)
      .onSnapshot(
        snap => {
          if (!snap.exists) {
            console.log(`No channel document exists for userId: ${userId}`);
            return;
          }
          const data = snap.data();
          const streamId = data?.streamId || null;
          console.log(`Received streamId update for userId ${userId}: ${streamId}`);
          onChange(streamId);
        },
        error => {
          console.error(`Error listening to streamId for userId ${userId}: ${error}`);
        }
      );
  }

}
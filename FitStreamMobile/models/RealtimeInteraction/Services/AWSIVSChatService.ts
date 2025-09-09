import { CloudPubSubService } from '../CloudPubSubService';
import { InteractionEvent } from '../InteractionEvent';
import { ChatRoom, ChatMessage, SendMessageRequest, ConnectionState } from 'amazon-ivs-chat-messaging';

/**
 * 
 * This file contains the implementation of the AWSIVSChatService class.
 * 
 * The AWSIVSChatService class is used to publish and subscribe to events in the AWS IVS chat service.
 */
export class AWSIVSChatService implements CloudPubSubService {
    private room: ChatRoom | null = null;
    private callback: ((event: InteractionEvent) => void) | null = null;
    private lambdaEndpoint: string;
    private chatRoomArn: string;
    private userId: string;
  
    constructor(chatRoomArn: string, userId: string) {
      this.chatRoomArn = chatRoomArn;
      this.userId = userId;
      this.lambdaEndpoint = 'https://tcn5gd4er7.execute-api.us-west-2.amazonaws.com/production/chat-token';
  
      (async () => {
        try {
          await this.setupChatRoom();
        } catch (err) {
          console.log('Initialization of chat room failed', err);
        }
      })();
    }
  
    private async setupChatRoom() {
      if (this.room) {
        await this.room.disconnect();
      }
  
      this.room = new ChatRoom({
        regionOrUrl: 'wss://edge.ivschat.us-west-2.amazonaws.com',
        tokenProvider: async () => {
          const requestBody = { userId: this.userId, roomArn: this.chatRoomArn };
  
          const resp = await fetch(this.lambdaEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
          });
  
          const text = await resp.text();
  
          const responseObj = JSON.parse(text);
          const data = typeof responseObj.body === 'string'
            ? JSON.parse(responseObj.body)
            : responseObj.body;
  
          return {
            token: data.token,
            sessionExpirationTime: new Date(data.sessionExpirationTime),
            tokenExpirationTime: new Date(data.tokenExpirationTime),
          };
        },
      });
  
      this.setupEventListeners();
      await this.connect();
    }
  
    private setupEventListeners() {
      if (!this.room) return;
  
      this.room.addListener('connecting', () => console.log('Connecting to chat room…'));
      this.room.addListener('connect',    () => console.log('Connected to the chat room'));
      this.room.addListener('disconnect', reason => {console.log('Disconnected from chatbot, reason::', reason);});
      this.room.addListener('message', (msg: ChatMessage) => {
        if (this.callback) {
          this.callback({
            type: 'CHAT',
            content: msg.content,
            userId: msg.sender?.userId || 'anonymous',
            timestamp: new Date(msg.sendTime),
            streamId: this.chatRoomArn,
          });
        }
      });
    }
  
    private async connect() {
      if (!this.room) {
        await this.setupChatRoom();
        return;
      }
      try {
        await this.room.connect();
      } catch (err) {
        setTimeout(() => this.connect(), 5000);
      }
    }
  
    async publishEvent(event: InteractionEvent) {
      if (!this.room) {
        await this.setupChatRoom();
      }
      try {
        await this.room!.sendMessage({
          action:    'SEND_MESSAGE',
          content:   event.content,
          requestId: Date.now().toString(),
          attributes: { userId: event.userId, type: event.type },
        });
      } catch (err) {
        console.error('Failed to send message:', err);
      }
    }
  
    onEvent(cb: (e: InteractionEvent) => void) {
      this.callback = cb;
    }
  
    async dispose() {
      if (this.room) {
        try {
          await this.room.disconnect();
        } catch (err) {
          console.log('Disconnection failed:', err);
        }
      }
      this.room = null;
    }
  }
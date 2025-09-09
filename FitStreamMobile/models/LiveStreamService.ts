import AuthService, { USE_MOCK_AUTH } from './AuthService';
import LiveSessionService from './LiveSessionService';
import { nanoid } from 'nanoid';
import firestore from '@react-native-firebase/firestore';

// Set to false to use real streaming service data instead of mock data
const USE_MOCK_STREAM = false;

// Live stream status types
export type StreamStatus = 'idle' | 'preparing' | 'live' | 'ended' | 'error';

// Stream event types
export enum StreamEventType {
  STREAM_CREATED = 'stream_created',
  STREAM_STARTED = 'stream_started',
  STREAM_ENDED = 'stream_ended',
  STREAM_ERROR = 'stream_error',
  VIEWER_JOINED = 'viewer_joined',
  VIEWER_LEFT = 'viewer_left',
  HEALTH_DATA_UPDATED = 'health_data_updated'
}

// Stream event interface
export interface StreamEvent {
  id: string;
  type: StreamEventType;
  timestamp: Date;
  data: any;
}

// Stream statistics
export interface StreamStats {
  viewerCount: number;
  duration: number; // in seconds
  startedAt?: Date;
  endedAt?: Date;
  avgBitrate?: number;
  peakViewers?: number;
}

// Mock stream data
interface MockStreamData {
  channelId: string;
  channelArn: string;
  streamKey: string;
  rtmpsUrl: string;
  playbackUrl: string;
  status: StreamStatus;
  sessionId: string;
  events: StreamEvent[];
  stats: StreamStats;
}

// Mock stream data for development
const MOCK_STREAMS: Record<string, MockStreamData> = {};

/**
 * Live Stream Service - Manages AWS IVS integration
 */
class LiveStreamService {
  /**
   * Create a stream for a session (coach only)
   * This would create an AWS IVS channel in a real implementation
   */
  async createStream(sessionId: string): Promise<{ 
    channelId: string;
    streamKey: string;
    playbackUrl: string;
    rtmpsUrl: string;
  }> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to create a stream');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can create a stream for this session');
    }
    
    // Check if session already has a channel
    if (session.channelId) {
      // Get existing stream data
      if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
        const existingStream = MOCK_STREAMS[session.channelId];
        
        if (existingStream) {
          return {
            channelId: existingStream.channelId,
            streamKey: existingStream.streamKey,
            playbackUrl: existingStream.playbackUrl,
            rtmpsUrl: existingStream.rtmpsUrl
          };
        }
      } else {
        // In a real implementation, you would get the channel data from AWS IVS
        // via your backend API
      }
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      // Create mock stream data
      const channelId = `channel_${nanoid(8)}`;
      const channelArn = `arn:aws:ivs:us-east-1:123456789012:channel/${channelId}`;
      const streamKey = `sk_${nanoid(24)}`;
      const rtmpsUrl = `rtmps://mock.ivs.amazonaws.com/app/${streamKey}`;
      const playbackUrl = `https://mock.ivs.amazonaws.com/hls/${channelId}.m3u8`;
      
      // Store mock stream data
      MOCK_STREAMS[channelId] = {
        channelId,
        channelArn,
        streamKey,
        rtmpsUrl,
        playbackUrl,
        status: 'idle',
        sessionId,
        events: [
          {
            id: nanoid(),
            type: StreamEventType.STREAM_CREATED,
            timestamp: new Date(),
            data: { channelId, channelArn }
          }
        ],
        stats: {
          viewerCount: 0,
          duration: 0
        }
      };
      
      // Update session with channel info
      await LiveSessionService.updateSession(sessionId, {
        channelId,
        streamKey,
        playbackUrl
      });
      
      return {
        channelId,
        streamKey,
        playbackUrl,
        rtmpsUrl
      };
    } else {
      try {
        // In a real implementation, this would call your backend API
        // which then calls AWS IVS API to create a channel
        // const response = await fetch(`https://api.example.com/sessions/${sessionId}/stream`, {
        //   method: 'POST',
        //   headers: {
        //     'Authorization': `Bearer ${await currentUser.getIdToken()}`
        //   }
        // });
        // const streamData = await response.json();
        
        // Update session with channel info
        // await LiveSessionService.updateSession(sessionId, {
        //   channelId: streamData.channelId,
        //   streamKey: streamData.streamKey,
        //   playbackUrl: streamData.playbackUrl
        // });
        
        // return streamData;
        
        // Placeholder implementation
        const channelId = `channel_${Date.now()}`;
        const streamKey = `sk_${nanoid(24)}`;
        const playbackUrl = `https://example.ivs.amazonaws.com/hls/${channelId}.m3u8`;
        const rtmpsUrl = `rtmps://example.ivs.amazonaws.com/app/${streamKey}`;
        
        // Update session with channel info
        await LiveSessionService.updateSession(sessionId, {
          channelId,
          streamKey,
          playbackUrl
        });
        
        return {
          channelId,
          streamKey,
          playbackUrl,
          rtmpsUrl
        };
      } catch (error) {
        console.error('Error creating stream:', error);
        throw new Error('Failed to create stream');
      }
    }
  }
  
  /**
   * Start streaming (coach only)
   * In a real app, this would be called when the coach starts broadcasting
   */
  async startStream(sessionId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to start a stream');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can start a stream for this session');
    }
    
    // Check if session has a channel
    if (!session.channelId) {
      throw new Error('No stream has been created for this session');
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      const mockStream = MOCK_STREAMS[session.channelId];
      
      if (!mockStream) {
        throw new Error('Stream data not found');
      }
      
      // Update stream status
      mockStream.status = 'live';
      mockStream.stats.startedAt = new Date();
      mockStream.events.push({
        id: nanoid(),
        type: StreamEventType.STREAM_STARTED,
        timestamp: new Date(),
        data: { sessionId }
      });
      
      // Update session
      await LiveSessionService.updateSession(sessionId, {
        isLive: true
      });
    } else {
      try {
        // In a real implementation, this would update the session state
        // The actual stream start would be handled by the IVS SDK when
        // the coach starts broadcasting
        await LiveSessionService.updateSession(sessionId, {
          isLive: true
        });
        
        // Record stream start event
        await firestore()
          .collection('stream_events')
          .add({
            sessionId,
            channelId: session.channelId,
            type: StreamEventType.STREAM_STARTED,
            timestamp: firestore.FieldValue.serverTimestamp(),
            coachId: currentUser.uid
          });
      } catch (error) {
        console.error('Error starting stream:', error);
        throw new Error('Failed to start stream');
      }
    }
  }
  
  /**
   * End streaming (coach only)
   */
  async endStream(sessionId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to end a stream');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can end a stream for this session');
    }
    
    // Check if session has a channel
    if (!session.channelId) {
      throw new Error('No stream has been created for this session');
    }
    
    // Check if session is live
    if (!session.isLive) {
      throw new Error('Session is not currently live');
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      const mockStream = MOCK_STREAMS[session.channelId];
      
      if (!mockStream) {
        throw new Error('Stream data not found');
      }
      
      // Update stream status
      mockStream.status = 'ended';
      mockStream.stats.endedAt = new Date();
      
      // Calculate duration if startedAt exists
      if (mockStream.stats.startedAt) {
        const endTime = mockStream.stats.endedAt || new Date();
        mockStream.stats.duration = Math.floor(
          (endTime.getTime() - mockStream.stats.startedAt.getTime()) / 1000
        );
      }
      
      mockStream.events.push({
        id: nanoid(),
        type: StreamEventType.STREAM_ENDED,
        timestamp: new Date(),
        data: { 
          sessionId,
          duration: mockStream.stats.duration 
        }
      });
      
      // Update session
      await LiveSessionService.updateSession(sessionId, {
        isLive: false
      });
    } else {
      try {
        // In a real implementation, this might stop the stream on IVS
        // via your backend API
        // await fetch(`https://api.example.com/sessions/${sessionId}/stream/end`, {
        //   method: 'POST',
        //   headers: {
        //     'Authorization': `Bearer ${await currentUser.getIdToken()}`
        //   }
        // });
        
        // Update session state
        await LiveSessionService.updateSession(sessionId, {
          isLive: false
        });
        
        // Record stream end event
        await firestore()
          .collection('stream_events')
          .add({
            sessionId,
            channelId: session.channelId,
            type: StreamEventType.STREAM_ENDED,
            timestamp: firestore.FieldValue.serverTimestamp(),
            coachId: currentUser.uid
          });
      } catch (error) {
        console.error('Error ending stream:', error);
        throw new Error('Failed to end stream');
      }
    }
  }
  
  /**
   * Join as a viewer (trainee)
   * This would be called when a user starts watching a stream
   */
  async joinStream(sessionId: string): Promise<string> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to join a stream');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if session has a channel and is live
    if (!session.channelId || !session.isLive) {
      throw new Error('This session is not currently streaming');
    }
    
    // Check if user is registered for this session
    const userRegistrations = await LiveSessionService.getUserRegistrations();
    const isRegistered = userRegistrations.some(
      reg => reg.sessionId === sessionId && reg.status === 'confirmed'
    );
    
    if (!isRegistered && session.coachId !== currentUser.uid) {
      throw new Error('You must be registered for this session to join the stream');
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      const mockStream = MOCK_STREAMS[session.channelId];
      
      if (!mockStream) {
        throw new Error('Stream data not found');
      }
      
      // Increment viewer count
      mockStream.stats.viewerCount += 1;
      mockStream.stats.peakViewers = Math.max(
        mockStream.stats.viewerCount,
        mockStream.stats.peakViewers || 0
      );
      
      // Add viewer joined event
      mockStream.events.push({
        id: nanoid(),
        type: StreamEventType.VIEWER_JOINED,
        timestamp: new Date(),
        data: { 
          userId: currentUser.uid,
          userName: currentUser.displayName || 'Unknown User'
        }
      });
      
      // Return playback URL
      return mockStream.playbackUrl;
    } else {
      try {
        // In a real implementation, this would record the viewer joining
        // and might fetch a token for authenticated viewing
        
        // Record viewer joined event
        await firestore()
          .collection('stream_events')
          .add({
            sessionId,
            channelId: session.channelId,
            type: StreamEventType.VIEWER_JOINED,
            timestamp: firestore.FieldValue.serverTimestamp(),
            userId: currentUser.uid,
            userName: currentUser.displayName || 'Unknown User'
          });
        
        // Update viewer count (this might be done by a cloud function in a real system)
        await firestore()
          .collection('live_sessions')
          .doc(sessionId)
          .update({
            currentViewers: firestore.FieldValue.increment(1)
          });
        
        // Return playback URL
        return session.playbackUrl || '';
      } catch (error) {
        console.error('Error joining stream:', error);
        throw new Error('Failed to join stream');
      }
    }
  }
  
  /**
   * Leave stream as a viewer
   */
  async leaveStream(sessionId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to leave a stream');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if session has a channel
    if (!session.channelId) {
      throw new Error('No stream for this session');
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      const mockStream = MOCK_STREAMS[session.channelId];
      
      if (!mockStream) {
        throw new Error('Stream data not found');
      }
      
      // Decrement viewer count but don't go below 0
      mockStream.stats.viewerCount = Math.max(0, mockStream.stats.viewerCount - 1);
      
      // Add viewer left event
      mockStream.events.push({
        id: nanoid(),
        type: StreamEventType.VIEWER_LEFT,
        timestamp: new Date(),
        data: { 
          userId: currentUser.uid,
          userName: currentUser.displayName || 'Unknown User'
        }
      });
    } else {
      try {
        // Record viewer left event
        await firestore()
          .collection('stream_events')
          .add({
            sessionId,
            channelId: session.channelId,
            type: StreamEventType.VIEWER_LEFT,
            timestamp: firestore.FieldValue.serverTimestamp(),
            userId: currentUser.uid,
            userName: currentUser.displayName || 'Unknown User'
          });
        
        // Update viewer count
        await firestore()
          .collection('live_sessions')
          .doc(sessionId)
          .update({
            currentViewers: firestore.FieldValue.increment(-1)
          });
      } catch (error) {
        console.error('Error leaving stream:', error);
        throw new Error('Failed to leave stream');
      }
    }
  }
  
  /**
   * Get stream statistics (coach only)
   */
  async getStreamStats(sessionId: string): Promise<StreamStats> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view stream statistics');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can view stream statistics');
    }
    
    // Check if session has a channel
    if (!session.channelId) {
      throw new Error('No stream has been created for this session');
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      const mockStream = MOCK_STREAMS[session.channelId];
      
      if (!mockStream) {
        throw new Error('Stream data not found');
      }
      
      return { ...mockStream.stats };
    } else {
      try {
        // In a real implementation, this would call your backend API
        // which would then fetch statistics from AWS IVS
        // const response = await fetch(`https://api.example.com/sessions/${sessionId}/stream/stats`, {
        //   method: 'GET',
        //   headers: {
        //     'Authorization': `Bearer ${await currentUser.getIdToken()}`
        //   }
        // });
        // return await response.json();
        
        // Placeholder implementation
        return {
          viewerCount: 0,
          duration: 0,
          avgBitrate: 0,
          peakViewers: 0
        };
      } catch (error) {
        console.error('Error fetching stream statistics:', error);
        throw new Error('Failed to fetch stream statistics');
      }
    }
  }
  
  /**
   * Get stream events (coach only)
   */
  async getStreamEvents(sessionId: string): Promise<StreamEvent[]> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view stream events');
    }
    
    // Get the session
    const session = await LiveSessionService.getSessionById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    // Check if user is the coach
    if (session.coachId !== currentUser.uid) {
      throw new Error('Only the coach can view stream events');
    }
    
    // Check if session has a channel
    if (!session.channelId) {
      throw new Error('No stream has been created for this session');
    }
    
    if (USE_MOCK_STREAM || USE_MOCK_AUTH) {
      const mockStream = MOCK_STREAMS[session.channelId];
      
      if (!mockStream) {
        throw new Error('Stream data not found');
      }
      
      return [...mockStream.events].sort((a, b) => 
        b.timestamp.getTime() - a.timestamp.getTime()
      );
    } else {
      try {
        // In a real implementation, this would fetch events from Firestore
        const snapshot = await firestore()
          .collection('stream_events')
          .where('sessionId', '==', sessionId)
          .orderBy('timestamp', 'desc')
          .get();
        
        return snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            type: data.type,
            timestamp: data.timestamp.toDate(),
            data: data.data || {}
          } as StreamEvent;
        });
      } catch (error) {
        console.error('Error fetching stream events:', error);
        throw new Error('Failed to fetch stream events');
      }
    }
  }
}

export default new LiveStreamService(); 
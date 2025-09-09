
/**
 * This file contains the definition of the InteractionEvent type.
 * 
 * The type can be one of the following:  
 * - CHAT: A chat message
 * - LIKE: A like event
 * - EMOJI: An emoji event
 * 
 * The content is the content of the event.
 * The userId is the user id of the user who sent the event.
 * The timestamp is the timestamp of the event.
 * The streamId is the stream id of the stream that the event is associated with.
 */
export type InteractionType = 'CHAT' | 'LIKE' | 'EMOJI';
  
  export interface InteractionEvent {
    type: InteractionType;
    content: string;
    userId: string;
    timestamp: Date;
    streamId: string;
  }
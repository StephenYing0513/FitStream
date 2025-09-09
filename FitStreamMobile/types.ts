// Session Categories
export enum SessionCategory {
  YOGA = 'yoga',
  HIIT = 'hiit',
  CARDIO = 'cardio',
  STRENGTH = 'strength',
  PILATES = 'pilates',
  DANCE = 'dance',
  MEDITATION = 'meditation',
  OTHER = 'other'
}

// Transaction Event Types
export enum TransactionEventType {
  RESERVATION_CREATED = 'reservation_created',
  RESERVATION_CONFIRMED = 'reservation_confirmed',
  RESERVATION_CANCELLED = 'reservation_cancelled',
  RESERVATION_REACTIVATED = 'reservation_reactivated',
  PAYMENT_INITIATED = 'payment_initiated',
  PAYMENT_COMPLETED = 'payment_completed',
  PAYMENT_FAILED = 'payment_failed',
  REFUND_INITIATED = 'refund_initiated',
  REFUND_COMPLETED = 'refund_completed',
  REFUND_FAILED = 'refund_failed'
}

// Transaction Event
export interface TransactionEvent {
  id: string;
  type: TransactionEventType;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
  data: any;
}

// Live Session
export interface LiveSession {
  id: string;
  title: string;
  description: string;
  coachId: string;
  coachName: string;
  scheduledStartTime: Date;
  scheduledEndTime: Date;
  isLive: boolean;
  isCancelled: boolean;
  price: number;
  maxParticipants: number;
  currentParticipants: number;
  categoryId: string;
  categoryName: string;
  thumbnailUrl?: string;
  channelId?: string;
  streamKey?: string;
  playbackUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Registration Status
export type RegistrationStatus = 
  | 'pending_payment'
  | 'payment_processing'
  | 'confirmed'
  | 'cancelled'
  | 'payment_failed'
  | 'refund_pending'
  | 'refunded';

// Session Registration
export interface SessionRegistration {
  id: string;
  sessionId: string;
  userId: string;
  userName: string;
  registeredAt: Date;
  status: RegistrationStatus;
  paymentAmount: number;
  paymentId?: string;
  transactionEvents: TransactionEvent[];
}

// User
export interface User {
  id: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isCoach: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// This file can be expanded to include other types used throughout the application 
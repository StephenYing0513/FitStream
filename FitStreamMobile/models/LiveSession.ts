import firestore from '@react-native-firebase/firestore';

// Session data interface
export interface LiveSession {
  id: string;
  title: string;
  description: string;
  coachId: string;
  coachName: string;
  scheduledStartTime: Date;
  scheduledEndTime: Date;
  price: number;
  maxParticipants: number;
  currentParticipants: number;
  categoryId: string;
  categoryName: string;
  thumbnailUrl?: string;
  isLive: boolean;
  isCancelled: boolean;
  channelId?: string;
  streamKey?: string;
  playbackUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Registration status types
export type RegistrationStatus = 
  | 'pending_payment' // Initial state when reservation is made
  | 'payment_processing' // Payment is being processed
  | 'confirmed' // Payment successful and registration confirmed
  | 'failed' // Payment failed
  | 'cancelled' // Cancelled by user or coach
  | 'refunded'; // Refunded by coach or system

// Session registration interface
export interface SessionRegistration {
  id: string;
  sessionId: string;
  userId: string;
  userName: string;
  registeredAt: Date;
  status: RegistrationStatus;
  paymentId?: string;
  paymentAmount: number;
  transactionEvents: TransactionEvent[];
}

// Transaction event for saga pattern
export interface TransactionEvent {
  id: string;
  type: TransactionEventType;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
  data: any;
}

// Event types for choreography-based saga
export enum TransactionEventType {
  RESERVATION_CREATED = 'reservation_created',
  PAYMENT_INITIATED = 'payment_initiated',
  PAYMENT_COMPLETED = 'payment_completed',
  PAYMENT_FAILED = 'payment_failed',
  RESERVATION_CONFIRMED = 'reservation_confirmed',
  RESERVATION_CANCELLED = 'reservation_cancelled',
  RESERVATION_FAILED = 'reservation_failed',
  REFUND_INITIATED = 'refund_initiated',
  REFUND_COMPLETED = 'refund_completed',
  REFUND_FAILED = 'refund_failed'
}

// Session categories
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

// Category items with display information
export interface SessionCategoryItem {
  id: string;
  name: string;
  description: string;
  iconName: string;
}

// Available categories
export const CATEGORIES: SessionCategoryItem[] = [
  {
    id: SessionCategory.YOGA,
    name: 'Yoga',
    description: 'Mind and body practices for stretching and relaxation',
    iconName: 'yoga'
  },
  {
    id: SessionCategory.HIIT,
    name: 'HIIT',
    description: 'High-intensity interval training',
    iconName: 'lightning-bolt'
  },
  {
    id: SessionCategory.CARDIO,
    name: 'Cardio',
    description: 'Heart-pumping aerobic exercises',
    iconName: 'heart-pulse'
  },
  {
    id: SessionCategory.STRENGTH,
    name: 'Strength',
    description: 'Build muscle and increase strength',
    iconName: 'weight-lifter'
  },
  {
    id: SessionCategory.PILATES,
    name: 'Pilates',
    description: 'Core strength and body alignment',
    iconName: 'human'
  },
  {
    id: SessionCategory.DANCE,
    name: 'Dance',
    description: 'Fun and rhythmic dance workouts',
    iconName: 'dance'
  },
  {
    id: SessionCategory.MEDITATION,
    name: 'Meditation',
    description: 'Mindfulness and mental wellbeing',
    iconName: 'meditation'
  },
  {
    id: SessionCategory.OTHER,
    name: 'Other',
    description: 'Other fitness activities',
    iconName: 'dumbbell'
  }
]; 
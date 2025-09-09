import AuthService from './AuthService';
import LiveSessionService from './LiveSessionService';
import { SessionRegistration, TransactionEventType } from './LiveSession';
import { nanoid } from 'nanoid';
import firestore from '@react-native-firebase/firestore';
import { apiConfig } from '../utils/api.config';

// Stripe publishable key (would be fetched from a secure backend in production)
const STRIPE_PUBLISHABLE_KEY = 'pk_test_your_publishable_key'; // Replace with actual key

// Payment method interfaces
export interface PaymentMethod {
  id: string;
  type: 'card' | 'apple_pay' | 'google_pay';
  isDefault: boolean;
  card?: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
    country: string;
  };
}

// Payment details interface
export interface PaymentDetails {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded';
  createdAt: Date;
  paymentMethodId: string;
  receiptUrl?: string;
  sessionId?: string;
  registrationId?: string;
  tipRecipientId?: string; // ID of the tip recipient
  paymentType?: string;    // 'course' or 'tip'
  description?: string;
  userName?: string;       // Name of the recipient or sender
}

// Credit card details
export interface CardDetails {
  number: string;
  expMonth: number;
  expYear: number;
  cvc: string;
  name: string;
  postalCode?: string;
}

/**
 * Payment Service - Handles all payment operations
 */
class PaymentService {
  
  /**
   * Get all available payment methods for the current user
   */
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to access payment methods');
    }
    
    try {
      console.log(`Fetching payment methods for user: ${currentUser.uid}`);
      const snapshot = await firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('paymentMethods')
        .get();
      
      if (snapshot.empty) {
        console.log('No payment methods found in database');
        return [];
      }
      
      const methods = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log(`Found payment method: ${doc.id}, isDefault: ${data.isDefault}`);
        return {
          id: doc.id,
          type: data.type || 'card',
          isDefault: data.isDefault || false,
          card: data.card ? {
            brand: data.card.brand || 'unknown',
            last4: data.card.last4 || '0000',
            expMonth: data.card.expMonth || 1,
            expYear: data.card.expYear || 2025,
            country: data.card.country || 'US'
          } : undefined
        };
      });
      console.log(`Total payment methods retrieved: ${methods.length}`);
      return methods;
    } catch (error) {
      console.error('Error fetching payment methods from Firestore:', error);
      throw new Error('Failed to fetch payment methods');
    }
  }
  
  /**
   * Add a new payment method
   */
  async addPaymentMethod(cardDetails: CardDetails): Promise<PaymentMethod> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to add a payment method');
    }
    
    try {
      console.log('Adding new payment method to Firebase');
      console.log('Current user ID:', currentUser.uid);
      
      // Get existing methods to determine if this is the first payment method
      const existingMethods = await this.getPaymentMethods();
      console.log('Existing payment methods count:', existingMethods.length);
      const isFirst = existingMethods.length === 0;
      
      // Detect card brand and get last4 digits
      const brand = this.detectCardBrand(cardDetails.number);
      const last4 = cardDetails.number.slice(-4);
      
      // Prepare payment method data
      const paymentMethodData = {
        type: 'card',
        isDefault: isFirst,
        card: {
          brand,
          last4,
          expMonth: cardDetails.expMonth,
          expYear: cardDetails.expYear,
          country: 'US'
        },
        createdAt: firestore.FieldValue.serverTimestamp()
      };
      
      console.log('Preparing to create payment method, data:', {
        type: paymentMethodData.type,
        isDefault: paymentMethodData.isDefault,
        card: {
          ...paymentMethodData.card,
          last4: '****'  // Hide actual card number
        }
      });
      
      // Add to Firestore
      const userRef = firestore().collection('users').doc(currentUser.uid);
      
      // Ensure user document exists
      const userDoc = await userRef.get();
      if (!userDoc.exists) {
        console.log('User document does not exist, creating basic user info');
        await userRef.set({
          email: currentUser.email || '',
          name: currentUser.displayName || '',
          createdAt: firestore.FieldValue.serverTimestamp()
        });
      }
      
      // Add payment method
      const docRef = await userRef.collection('paymentMethods').add(paymentMethodData);
      
      console.log(`Payment method created successfully, ID: ${docRef.id}`);
      
      // If first payment method, set as default
      if (isFirst) {
        console.log('This is the first payment method, setting as default');
        await this.setDefaultPaymentMethod(docRef.id);
      }
      
      // Return the created payment method
      return {
        id: docRef.id,
        type: 'card',
        isDefault: isFirst,
        card: {
          brand,
          last4,
          expMonth: cardDetails.expMonth,
          expYear: cardDetails.expYear,
          country: 'US'
        }
      };
    } catch (error) {
      console.error('Error adding payment method to Firestore:', error);
      if (error instanceof Error) {
        throw new Error(`Failed to add payment method: ${error.message}`);
      }
      throw new Error('Failed to add payment method');
    }
  }
  
  /**
   * Set a payment method as default
   */
  async setDefaultPaymentMethod(paymentMethodId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to update payment methods');
    }
    
    try {
      console.log(`Setting payment method ${paymentMethodId} as default`);
      const paymentMethodsRef = firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('paymentMethods');
      
      const batch = firestore().batch();
      
      const snapshot = await paymentMethodsRef.get();
      
      const targetDoc = snapshot.docs.find(doc => doc.id === paymentMethodId);
      if (!targetDoc) {
        throw new Error('Payment method not found');
      }
      
      // Update default status for all payment methods
      snapshot.docs.forEach(doc => {
        const isDefault = doc.id === paymentMethodId;
        batch.update(doc.ref, { isDefault });
      });
      
      await batch.commit();
      console.log('Default payment method updated successfully');
    } catch (error) {
      console.error('Error setting default payment method in Firestore:', error);
      throw new Error('Failed to set default payment method');
    }
  }
  
  /**
   * Delete a payment method
   */
  async deletePaymentMethod(paymentMethodId: string): Promise<void> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to delete payment methods');
    }
    
    try {
      console.log(`Deleting payment method: ${paymentMethodId}`);
      const paymentMethodRef = firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('paymentMethods')
        .doc(paymentMethodId);
      
      const doc = await paymentMethodRef.get();
      
      if (!doc.exists) {
        throw new Error('Payment method not found');
      }
      
      const wasDefault = doc.data()?.isDefault || false;
      
      await paymentMethodRef.delete();
      console.log('Payment method deleted successfully');
      
      // If the deleted method was the default, select a new default
      if (wasDefault) {
        console.log('Deleted payment method was default, selecting new default');
        const remainingMethods = await this.getPaymentMethods();
        if (remainingMethods.length > 0) {
          await this.setDefaultPaymentMethod(remainingMethods[0].id);
        }
      }
    } catch (error) {
      console.error('Error deleting payment method from Firestore:', error);
      throw new Error('Failed to delete payment method');
    }
  }
  
  /**
   * Process payment for a session registration
   * Returns payment details if successful
   */
  async processSessionPayment(
    registrationId: string, 
    paymentMethodId?: string
  ): Promise<PaymentDetails> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to make a payment');
    }
    
    // Get available payment methods
    const paymentMethods = await this.getPaymentMethods();
    
    // If no payment method ID is provided, use the default
    let selectedMethodId = paymentMethodId;
    if (!selectedMethodId) {
      const defaultMethod = paymentMethods.find(m => m.isDefault);
      if (!defaultMethod) {
        throw new Error('No default payment method available');
      }
      selectedMethodId = defaultMethod.id;
    }
    
    // Confirm payment method exists
    const paymentMethod = paymentMethods.find(m => m.id === selectedMethodId);
    if (!paymentMethod) {
      throw new Error('Payment method not found');
    }
    
    try {
      // Get session registration information
      const registrations = await LiveSessionService.getUserRegistrations();
      const registration = registrations.find(reg => reg.id === registrationId);
      
      if (!registration) {
        throw new Error('Session registration not found');
      }
      
      if (registration.status === 'confirmed') {
        throw new Error('This session has already been paid for');
      }
      
      // In a real implementation, this would call the Stripe API for actual payment
      // For the current implementation, we just simulate a successful payment
      
      const paymentId = nanoid();
      
      // Create payment record
      const paymentData: PaymentDetails = {
        id: paymentId,
        amount: registration.paymentAmount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: new Date(),
        paymentMethodId: selectedMethodId,
        sessionId: registration.sessionId,
        registrationId: registrationId,
        receiptUrl: `https://example.com/receipts/${paymentId}`
      };
      
      // Save payment record to Firestore
      await firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('payments')
        .doc(paymentId)
        .set(paymentData);
      
      // Update session registration status
      await LiveSessionService.processPayment(registrationId, selectedMethodId);
      
      return paymentData;
    } catch (error) {
      console.error('Error processing payment:', error);
      throw new Error('Payment processing failed');
    }
  }
  
  /**
   * Get payment history for the current user
   */
  async getPaymentHistory(): Promise<PaymentDetails[]> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view payment history');
    }
    
    console.log('Fetching payment history for user:', currentUser.uid);
    
    try {
      // Try to get payments from various possible locations
      let payments: PaymentDetails[] = [];
      
      // 1. Check in top-level payments collection with userId field
      try {
        console.log('Checking in payments collection with userId field...');
        const paymentsUserIdSnapshot = await firestore()
          .collection('payments')
          .where('userId', '==', currentUser.uid)
          .get();
        
        console.log(`Found ${paymentsUserIdSnapshot.size} records in payments with userId=${currentUser.uid}`);
        
        if (!paymentsUserIdSnapshot.empty) {
          const globalPaymentsUserId = paymentsUserIdSnapshot.docs.map(doc => {
            const data = doc.data();
            console.log('Payment record structure:', data);
            
            return {
              id: doc.id,
              amount: data.amount,
              currency: data.currency || 'USD',
              status: data.status || 'succeeded',
              createdAt: data.createdAt?.toDate() || new Date(),
              paymentMethodId: data.paymentMethodId || '',
              receiptUrl: data.receiptUrl || '',
              sessionId: data.sessionId || null,
              registrationId: data.registrationId || null,
              tipRecipientId: data.tipRecipientId || null,
              paymentType: data.paymentType || 'course', // Default to 'course' if not specified
              description: data.description || '',
              userName: data.userName || 'Anonymous'
            };
          });
          
          payments = [...payments, ...globalPaymentsUserId];
        }
      } catch (error) {
        console.log('Error checking payments with userId:', error);
      }
      
      // Sort combined results by date
      payments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      console.log(`Returning ${payments.length} total payment records`);
      return payments;
    } catch (error) {
      console.error('Error fetching payment history from Firestore:', error);
      throw new Error('Failed to fetch payment history');
    }
  }
  
  /**
   * Get receipt URL for a payment
   */
  async getPaymentReceipt(paymentId: string): Promise<string> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view receipts');
    }
    
    try {
      const doc = await firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('payments')
        .doc(paymentId)
        .get();
      
      if (!doc.exists) {
        throw new Error('Payment information not found');
      }
      
      const data = doc.data();
      return data?.receiptUrl || '';
    } catch (error) {
      console.error('Error fetching payment receipt:', error);
      throw new Error('Failed to fetch payment receipt');
    }
  }
  
  /**
   * Process tip payment for a user during live session
   * @param recipientId The ID of the user to send tip to
   * @param amount The tip amount in cents
   * @param sessionId The ID of the session where the tip is being sent
   * @param paymentMethodId Optional payment method ID, uses default if not provided
   * @returns Payment details if successful
   */
  async processTip(
    recipientId: string,
    amount: number,
    sessionId: string,
    paymentMethodId?: string
  ): Promise<PaymentDetails> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to send a tip');
    }
    
    if (amount <= 0) {
      throw new Error('Tip amount must be greater than zero');
    }
    
    // Get available payment methods
    const paymentMethods = await this.getPaymentMethods();
    
    // If no payment method ID is provided, use the default
    let selectedMethodId = paymentMethodId;
    if (!selectedMethodId) {
      const defaultMethod = paymentMethods.find(m => m.isDefault);
      if (!defaultMethod) {
        throw new Error('No default payment method available');
      }
      selectedMethodId = defaultMethod.id;
    }
    
    // Confirm payment method exists
    const paymentMethod = paymentMethods.find(m => m.id === selectedMethodId);
    if (!paymentMethod) {
      throw new Error('Payment method not found');
    }
    
    try {
      // Here we call the backend API to handle the actual payment
      // The backend will communicate with Stripe to process the payment
      const response = await fetch(`${apiConfig.backendUrl}/payments/tips`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await currentUser.getIdToken()}`
        },
        body: JSON.stringify({
          recipientId,
          amount,
          sessionId,
          paymentMethodId: selectedMethodId,
          // Other potentially needed information
          card: paymentMethod.card
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to process tip');
      }
      
      const paymentData = await response.json();
      
      return {
        id: paymentData.id,
        amount: paymentData.amount,
        currency: paymentData.currency || 'USD',
        status: paymentData.status || 'succeeded',
        createdAt: new Date(paymentData.createdAt || Date.now()),
        paymentMethodId: selectedMethodId,
        sessionId: sessionId,
        tipRecipientId: recipientId,
        receiptUrl: paymentData.receiptUrl || `https://example.com/receipts/${paymentData.id}`,
        paymentType: 'tip',
        description: `Tip for live session`,
        userName: paymentData.userName || 'Anonymous'
      };
    } catch (error) {
      console.error('Error processing tip:', error);
      
      // If there is a network error, we can handle it here
      // Temporarily simulate successful payment for development, remove this code in production
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.warn('Network error, using mock success response for development');
        const mockPaymentId = nanoid();
        
        return {
          id: mockPaymentId,
          amount: amount,
          currency: 'USD',
          status: 'succeeded',
          createdAt: new Date(),
          paymentMethodId: selectedMethodId,
          sessionId: sessionId,
          tipRecipientId: recipientId,
          receiptUrl: `https://example.com/receipts/${mockPaymentId}`,
          paymentType: 'tip',
          description: `Tip for live session`,
          userName: 'Anonymous'
        };
      }
      
      throw error instanceof Error 
        ? error 
        : new Error('Tip processing failed');
    }
  }
  
  /**
   * Detect credit card brand based on card number
   * @private
   */
  private detectCardBrand(cardNumber: string): string {
    // Remove all non-digit characters
    const cleanNumber = cardNumber.replace(/\D/g, '');
    
    // Detect brand based on card number prefix
    if (/^4/.test(cleanNumber)) {
      return 'visa';
    } else if (/^5[1-5]/.test(cleanNumber)) {
      return 'mastercard';
    } else if (/^3[47]/.test(cleanNumber)) {
      return 'amex';
    } else if (/^6(?:011|5)/.test(cleanNumber)) {
      return 'discover';
    } else {
      return 'unknown';
    }
  }
  
  /**
   * Get income records - all tips and course payments received by the current user
   */
  async getIncomeHistory(): Promise<{
    tips: any[];
    courseFees: any[];
    totalIncome: number;
    totalTips: number;
    totalCourseFees: number;
  }> {
    const currentUser = AuthService.getCurrentUser();
    
    if (!currentUser) {
      throw new Error('You must be logged in to view income history');
    }
    
    try {
      let tips: any[] = [];
      let courseFees: any[] = [];
      
      try {
        // Get tips received by the user - without orderBy to avoid index requirement
        const tipsSnapshot = await firestore()
          .collection('tips')
          .where('recipientId', '==', currentUser.uid)
          .get();
        
        // Process tip records
        tips = tipsSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            amount: data.amount,
            currency: data.currency || 'USD',
            status: data.status || 'succeeded',
            createdAt: data.createdAt?.toDate() || new Date(),
            sessionId: data.sessionId,
            userId: data.userId, // ID of the user who sent the tip
            userName: data.userName || 'Anonymous', // User name
            paymentType: 'tip'
          };
        });
        
        // Sort manually in memory instead of in the query
        tips.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      } catch (error) {
        console.log('Error fetching tips:', error);
        // Continue with empty tips array
      }
      
      try {
        // Get course payments received by the user - without orderBy to avoid index requirement
        const coursePaymentsSnapshot = await firestore()
          .collection('coursePayments')
          .where('hostId', '==', currentUser.uid)
          .get();
        
        // Process course payment records
        courseFees = coursePaymentsSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            amount: data.amount,
            currency: data.currency || 'USD',
            status: data.status || 'succeeded',
            createdAt: data.createdAt?.toDate() || new Date(),
            courseId: data.courseId,
            courseName: data.courseName || 'Course',
            userId: data.userId, // ID of the user who paid for the course
            userName: data.userName || 'Anonymous', // User name
            paymentType: 'course'
          };
        });
        
        // Sort manually in memory instead of in the query
        courseFees.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      } catch (error) {
        console.log('Error fetching course payments:', error);
        // Continue with empty courseFees array
      }
      
      // Calculate total income
      const totalTips = tips.reduce((sum, tip) => sum + tip.amount, 0);
      const totalCourseFees = courseFees.reduce((sum, fee) => sum + fee.amount, 0);
      const totalIncome = totalTips + totalCourseFees;
      
      return {
        tips,
        courseFees,
        totalIncome,
        totalTips,
        totalCourseFees
      };
    } catch (error) {
      console.error('Error fetching income history:', error);
      throw new Error('Failed to fetch income history');
    }
  }
}

export default new PaymentService(); 
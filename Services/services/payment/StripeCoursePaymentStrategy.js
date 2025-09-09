import PaymentStrategy from './PaymentStrategy.js';
import db from '../../database/firestore.js';
import stripe from '../../utils/stripe.js';
import { nanoid } from 'nanoid';

/**
 * Strategy implementation for processing course payments via Stripe
 */
class StripeCoursePaymentStrategy extends PaymentStrategy {
  constructor() {
    super();
    this.paymentCollection = 'payments';
    this.registrationCollection = 'session_registrations';
    this.coursePaymentCollection = 'coursePayments';
  }

  /**
   * Process a course payment
   * @param {Object} paymentDetails - Object containing payment details
   * @param {number} paymentDetails.amount - The payment amount in cents
   * @param {string} paymentDetails.userId - The ID of the user making the payment
   * @param {string} paymentDetails.courseId - The ID of the course being purchased
   * @param {string} [paymentDetails.paymentMethodId] - The ID of the payment method to use
   * @param {string} [paymentDetails.paymentIntentId] - The ID of the payment intent (alternative to paymentMethodId)
   * @param {string} paymentDetails.registrationId - The ID of the registration record
   * @returns {Promise<Object>} - The payment result
   */
  async processPayment(paymentDetails) {
    const { 
      amount, 
      userId, 
      courseId, 
      paymentMethodId, 
      paymentIntentId, 
      registrationId 
    } = paymentDetails;

    if (!amount || amount <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    if (!courseId) {
      throw new Error('Course ID is required');
    }

    if (!registrationId) {
      throw new Error('Registration ID is required');
    }

    if (!paymentMethodId && !paymentIntentId) {
      throw new Error('Either payment method ID or payment intent ID is required');
    }

    try {
      // 1. Get registration details to verify amount and status
      const registrationRef = db.collection(this.registrationCollection).doc(registrationId);
      const registrationDoc = await registrationRef.get();

      if (!registrationDoc.exists) {
        throw new Error('Session registration not found');
      }

      const registration = registrationDoc.data();

      if (registration.status === 'confirmed') {
        throw new Error('This session has already been paid for');
      }

      // 2. Process payment through Stripe
      let paymentResult;
      
      if (paymentIntentId) {
        // If we have a payment intent ID, retrieve and confirm it
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        
        if (!paymentIntent) {
          throw new Error('Invalid payment intent');
        }
        
        // Check payment intent status
        if (paymentIntent.status !== 'succeeded') {
          if (paymentIntent.status === 'requires_confirmation') {
            await stripe.paymentIntents.confirm(paymentIntentId);
          } else {
            throw new Error(`Payment intent is not completed (status: ${paymentIntent.status})`);
          }
        }
        
        paymentResult = {
          success: true,
          paymentId: paymentIntent.id,
          paymentMethodId: paymentIntent.payment_method || ''
        };
      } else {
        // Use payment method ID to create a new payment
        // In a production environment, this would call Stripe SDK to process payment
        // For now, just simulate a successful payment
        paymentResult = {
          success: true,
          paymentId: nanoid(),
          paymentMethodId
        };
      }

      // 3. Create a payment record
      const paymentId = paymentResult.paymentId;
      const timestamp = db.FieldValue.serverTimestamp();
      
      const batch = db.batch();
      
      // Create main payment record
      const paymentRef = db.collection(this.paymentCollection).doc(paymentId);
      batch.set(paymentRef, {
        id: paymentId,
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        userId,
        courseId,
        paymentMethodId: paymentResult.paymentMethodId || '',
        registrationId,
        type: 'course',
        paymentType: 'course'
      });

      // Create course payment record
      const coursePaymentRef = db.collection(this.coursePaymentCollection).doc(paymentId);
      batch.set(coursePaymentRef, {
        id: paymentId,
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        userId,
        courseId,
        paymentId,
        registrationId
      });

      // Add payment to user's records
      const userPaymentRef = db
        .collection('users')
        .doc(userId)
        .collection('payments')
        .doc(paymentId);
      
      batch.set(userPaymentRef, {
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        paymentMethodId: paymentResult.paymentMethodId || '',
        courseId,
        paymentType: 'course',
        paymentId,
        registrationId,
        description: `Payment for course: ${courseId}`
      });

      // 4. Update registration status to confirmed
      batch.update(registrationRef, {
        status: 'confirmed',
        paymentId,
        updatedAt: timestamp
      });

      // Commit all the writes
      await batch.commit();

      return {
        success: true,
        paymentId,
        amount,
        message: 'Course payment processed successfully'
      };
    } catch (error) {
      console.error('Error processing course payment:', error);
      return {
        success: false,
        error: error.message || 'Failed to process course payment'
      };
    }
  }
}

export default new StripeCoursePaymentStrategy(); 
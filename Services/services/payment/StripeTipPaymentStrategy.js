import PaymentStrategy from './PaymentStrategy.js';
import db from '../../database/firestore.js';
import stripe from '../../utils/stripe.js';

/**
 * Strategy for processing tip payments via Stripe
 */
class StripeTipPaymentStrategy extends PaymentStrategy {
  /**
   * Process a tip payment using Stripe
   * @param {Object} paymentDetails - Object containing payment details
   * @param {string} paymentDetails.paymentIntentId - The Stripe payment intent ID
   * @param {number} paymentDetails.amount - The amount of the tip in cents
   * @param {string} paymentDetails.userId - The user ID of the person sending the tip
   * @param {string} paymentDetails.trainerId - The trainer ID who receives the tip
   * @param {string} paymentDetails.sessionId - The associated session ID (optional)
   * @returns {Promise<Object>} - The result of the payment processing
   */
  async processPayment(paymentDetails) {
    try {
      // Extract parameters
      const { paymentIntentId, amount, userId, trainerId, sessionId } = paymentDetails;
      
      // Validate inputs
      if (!paymentIntentId) {
        throw new Error('Payment intent ID is required');
      }

      if (!amount || amount <= 0) {
        throw new Error('Valid payment amount is required');
      }

      if (!userId) {
        throw new Error('User ID is required');
      }

      if (!trainerId) {
        throw new Error('Trainer ID is required');
      }
      
      // Verify the trainer exists
      const trainerExists = await this.verifyTrainerExists(trainerId);
      if (!trainerExists) {
        throw new Error('Trainer not found');
      }
      
      // Retrieve payment intent to ensure it's valid and not already used
      console.log(`Retrieving payment intent: ${paymentIntentId}`);
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      // Validate payment intent
      if (!paymentIntent) {
        throw new Error('Invalid payment intent');
      }
      
      // Check the payment intent status
      if (paymentIntent.status !== 'succeeded') {
        if (paymentIntent.status === 'requires_confirmation') {
          // Confirm the payment intent if needed
          await stripe.paymentIntents.confirm(paymentIntentId);
        } else {
          throw new Error(`Payment intent is not completed (status: ${paymentIntent.status})`);
        }
      }
      
      // Begin transaction
      const batch = db.batch();
      
      // Create timestamp for consistent use
      const timestamp = db.FieldValue.serverTimestamp();
      
      // Create payment record
      const paymentRef = db.collection('payments').doc();
      batch.set(paymentRef, {
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        paymentIntentId,
        userId,
        paymentMethodId: paymentIntent.payment_method || '',
        paymentType: 'tip',
        tipRecipientId: trainerId,
        sessionId: sessionId || null
      });
      
      // Create tip record
      const tipRef = db.collection('tips').doc();
      batch.set(tipRef, {
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        paymentId: paymentRef.id,
        userId,
        trainerId,
        sessionId: sessionId || null,
        paymentIntentId
      });
      
      // Add payment record to user's payments subcollection
      const userPaymentRef = db
        .collection('users')
        .doc(userId)
        .collection('payments')
        .doc(paymentRef.id);
      
      batch.set(userPaymentRef, {
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        paymentMethodId: paymentIntent.payment_method || '',
        paymentIntentId,
        paymentType: 'tip',
        tipRecipientId: trainerId,
        sessionId: sessionId || null,
        description: `Tip to coach`
      });
      
      // Also add receipt to trainer's income records
      const trainerIncomeRef = db
        .collection('users')
        .doc(trainerId)
        .collection('income')
        .doc(tipRef.id);
      
      // Get user name for trainer's income record
      let userName = 'Anonymous';
      try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          userName = userDoc.data().displayName || userDoc.data().name || 'Anonymous';
        }
      } catch (error) {
        console.error('Error fetching user name:', error);
      }
      
      batch.set(trainerIncomeRef, {
        amount,
        currency: 'USD',
        status: 'succeeded',
        createdAt: timestamp,
        paymentId: paymentRef.id,
        tipId: tipRef.id,
        userId,
        userName,
        sessionId: sessionId || null,
        paymentType: 'tip'
      });
      
      // Update trainer's total tips received in a transaction to avoid race conditions
      await db.runTransaction(async (transaction) => {
        const trainerRef = db.collection('users').doc(trainerId);
        const trainerDoc = await transaction.get(trainerRef);
        
        if (!trainerDoc.exists) {
          throw new Error('Trainer document does not exist');
        }
        
        const trainerData = trainerDoc.data();
        const totalTipsReceived = (trainerData.totalTipsReceived || 0) + amount;
        const totalTipsCount = (trainerData.totalTipsCount || 0) + 1;
        
        transaction.update(trainerRef, { 
          totalTipsReceived,
          totalTipsCount,
          lastTipReceivedAt: timestamp
        });
      });
      
      // Commit all the writes
      await batch.commit();
      
      return {
        success: true,
        paymentId: paymentRef.id,
        tipId: tipRef.id,
        amount,
        message: 'Tip payment processed successfully'
      };
    } catch (error) {
      console.error('Error processing tip payment:', error);
      return {
        success: false,
        error: error.message || 'Failed to process tip payment'
      };
    }
  }
  
  /**
   * Verify that the trainer exists
   * @private
   * @param {string} trainerId - The trainer ID to verify
   * @returns {Promise<boolean>} - Whether the trainer exists
   */
  async verifyTrainerExists(trainerId) {
    try {
      const trainerRef = db.collection('users').doc(trainerId);
      const doc = await trainerRef.get();
      return doc.exists;
    } catch (error) {
      console.error('Error verifying trainer exists:', error);
      return false;
    }
  }
}

export default new StripeTipPaymentStrategy(); 
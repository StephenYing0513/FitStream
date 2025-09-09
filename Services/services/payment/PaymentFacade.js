import StripeCoursePaymentStrategy from './StripeCoursePaymentStrategy.js';
import StripeTipPaymentStrategy from './StripeTipPaymentStrategy.js';
import PaymentProcessor from './PaymentProcessor.js';
import db from '../../database/firestore.js';

/**
 * PaymentFacade - Provides a simplified interface for handling various payment operations
 */
class PaymentFacade {
  constructor() {
    this.coursepaymentProcessor = new PaymentProcessor();
    this.tipPaymentProcessor = new PaymentProcessor();
    
    // Initialize with default payment strategies
    // Passing the strategy objects directly (they are already instantiated)
    this.coursepaymentProcessor.setPaymentStrategy(StripeCoursePaymentStrategy);
    this.tipPaymentProcessor.setPaymentStrategy(StripeTipPaymentStrategy);
    
    // Log to verify strategies are properly set
    console.log('Course payment strategy set:', typeof StripeCoursePaymentStrategy.processPayment === 'function');
    console.log('Tip payment strategy set:', typeof StripeTipPaymentStrategy.processPayment === 'function');
  }
  
  /**
   * Process payment for a course
   * @param {number} amount - The payment amount in cents
   * @param {string} userId - The ID of the user making the payment
   * @param {string} courseId - The ID of the course being purchased
   * @param {string} paymentMethodId - The ID of the payment method to use
   * @param {string} registrationId - The ID of the course registration
   * @returns {Promise<Object>} - The result of the payment operation
   */
  async payForCourse(amount, userId, courseId, paymentMethodId, registrationId) {
    try {
      await this._validateUser(userId);
      
      // Determine if we're using a payment method ID or a payment intent ID
      const isPaymentIntent = paymentMethodId && paymentMethodId.startsWith('pi_');
      
      // Prepare payment details
      const paymentDetails = {
        amount,
        userId,
        courseId,
        registrationId
      };
      
      // Add the appropriate payment identifier
      if (isPaymentIntent) {
        paymentDetails.paymentIntentId = paymentMethodId;
      } else {
        paymentDetails.paymentMethodId = paymentMethodId;
      }
      
      const result = await this.coursepaymentProcessor.processPayment(paymentDetails);
      
      return {
        success: true,
        ...result
      };
    } catch (error) {
      console.error('Error in payForCourse:', error);
      return {
        success: false,
        error: error.message || 'Failed to process course payment'
      };
    }
  }
  
  /**
   * Process payment for a tip
   * @param {Object} paymentDetails - Object containing all payment details
   * @param {number} paymentDetails.amount - The tip amount in cents
   * @param {string} paymentDetails.userId - The ID of the user sending the tip
   * @param {string} paymentDetails.trainerId - The ID of the trainer receiving the tip
   * @param {string} paymentDetails.paymentIntentId - The ID of the Stripe payment intent
   * @param {string} [paymentDetails.sessionId] - The ID of the associated session (optional)
   * @returns {Promise<Object>} - The result of the tip operation
   */
  async sendTip(paymentDetails) {
    try {
      // Using the payment processor with the tip strategy
      const result = await this.tipPaymentProcessor.processPayment(paymentDetails);
      
      // The StripeTipPaymentStrategy already returns a success property
      return result;
    } catch (error) {
      console.error('Error in sendTip:', error);
      return {
        success: false,
        error: error.message || 'Failed to process tip payment'
      };
    }
  }

  /**
   * Validate that a user exists
   * @param {string} userId - The user ID to validate
   * @private
   */
  async _validateUser(userId) {
    if (!userId) {
      throw new Error('User ID is required');
    }

    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      throw new Error('User not found');
    }
    
    return true;
  }
}

// Export a singleton instance
export default new PaymentFacade(); 
/**
 * PaymentStrategy Interface
 * Defines the contract for payment strategies
 */
class PaymentStrategy {
  /**
   * Process a payment
   * @param {number} amount - The payment amount in cents
   * @param {string} userId - The ID of the user making the payment
   * @param {string} targetId - The ID of the recipient (course or trainer)
   * @param {string} paymentMethodId - The ID of the payment method to use
   * @returns {Promise<Object>} - The payment result
   */
  async processPayment(amount, userId, targetId, paymentMethodId) {
    throw new Error('Method processPayment() must be implemented by subclasses');
  }
}

export default PaymentStrategy; 
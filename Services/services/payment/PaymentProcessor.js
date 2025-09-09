/**
 * Payment processor - A context class for the strategy pattern
 * Manages payment strategies and delegates payment processing to them
 */
class PaymentProcessor {
  constructor() {
    this.strategy = null;
  }
  
  /**
   * Set the payment strategy to use
   * @param {Object} strategy - The payment strategy to use
   */
  setPaymentStrategy(strategy) {
    this.strategy = strategy;
  }
  
  /**
   * Process a payment using the current strategy
   * Supports both individual arguments and a single object with all parameters
   * @param {any} args - Arguments to pass to the strategy
   * @returns {Promise<Object>} - The result of the payment processing
   */
  async processPayment(...args) {
    if (!this.strategy) {
      throw new Error('Payment strategy not set');
    }
    
    // Check if first argument is an object and it's the only argument
    // This allows us to support both old-style calls with multiple arguments
    // and new-style calls with a single payment details object
    if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
      return this.strategy.processPayment(args[0]);
    }
    
    // For backward compatibility, pass all arguments through
    return this.strategy.processPayment(...args);
  }
}

export default PaymentProcessor; 
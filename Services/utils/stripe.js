import Stripe from 'stripe';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Make sure STRIPE_SECRET_KEY environment variable is set
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_replace_with_your_test_key';

// Initialize Stripe client
const stripe = new Stripe(STRIPE_SECRET_KEY);

/**
 * Create a payment intent
 * @param {Object|number} options - Payment intent options or amount in cents
 * @param {string} customerId - Customer ID (optional, legacy support)
 * @returns {Promise<Object>} Payment intent object
 */
export const createPaymentIntent = async (options, customerId = null) => {
  try {
    let paymentIntentParams;
    
    // Support two calling methods: pass amount directly or pass options object
    if (typeof options === 'number') {
      // Legacy API compatibility: if amount is passed directly
      paymentIntentParams = {
        amount: options,
        currency: 'usd',
        description: 'FitStream payment',
      };
      
      // Add customer ID to payment intent if provided
      if (customerId) {
        paymentIntentParams.customer = customerId;
      }
    } else {
      // New API: complete options object is passed
      paymentIntentParams = {
        amount: options.amount,
        currency: options.currency || 'usd',
        description: options.description || 'FitStream payment',
      };
      
      // Add optional parameters if provided
      if (options.payment_method) {
        paymentIntentParams.payment_method = options.payment_method;
      }
      
      if (options.confirm) {
        paymentIntentParams.confirm = options.confirm;
      }
      
      if (options.setup_future_usage) {
        paymentIntentParams.setup_future_usage = options.setup_future_usage;
      }
      
      if (options.metadata) {
        paymentIntentParams.metadata = options.metadata;
      }
      
      if (options.customerId || customerId) {
        paymentIntentParams.customer = options.customerId || customerId;
      }
    }

    console.log('Creating payment intent with params:', JSON.stringify(paymentIntentParams, null, 2));
    const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);
    return paymentIntent;
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw error;
  }
};

/**
 * Retrieve a payment intent
 * @param {string} paymentIntentId - Payment intent ID
 * @returns {Promise<Object>} Payment intent object
 */
export const retrievePaymentIntent = async (paymentIntentId) => {
  try {
    return await stripe.paymentIntents.retrieve(paymentIntentId);
  } catch (error) {
    console.error('Error retrieving payment intent:', error);
    throw error;
  }
};

/**
 * Confirm a payment intent
 * @param {string} paymentIntentId - Payment intent ID
 * @returns {Promise<Object>} Confirmed payment intent object
 */
export const confirmPaymentIntent = async (paymentIntentId) => {
  try {
    return await stripe.paymentIntents.confirm(paymentIntentId);
  } catch (error) {
    console.error('Error confirming payment intent:', error);
    throw error;
  }
};

/**
 * Create a setup intent to save payment method for future use
 * @param {Object} options - Setup intent options
 * @returns {Promise<Object>} Setup intent object
 */
export const createSetupIntent = async (options = {}) => {
  try {
    const setupIntentParams = {
      usage: options.usage || 'off_session',
    };
    
    if (options.customerId) {
      setupIntentParams.customer = options.customerId;
    }
    
    if (options.metadata) {
      setupIntentParams.metadata = options.metadata;
    }
    
    if (options.payment_method) {
      setupIntentParams.payment_method = options.payment_method;
    }
    
    if (options.payment_method_types) {
      setupIntentParams.payment_method_types = options.payment_method_types;
    } else {
      setupIntentParams.payment_method_types = ['card'];
    }
    
    console.log('Creating setup intent with params:', JSON.stringify(setupIntentParams, null, 2));
    const setupIntent = await stripe.setupIntents.create(setupIntentParams);
    return setupIntent;
  } catch (error) {
    console.error('Error creating setup intent:', error);
    throw error;
  }
};

export default stripe; 
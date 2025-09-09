import paymentFacade from '../services/payment/PaymentFacade.js';
import { createPaymentIntent, createSetupIntent } from '../utils/stripe.js';
import db from '../database/firestore.js';

/**
 * Process a course payment
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const processCoursePayment = async (req, res) => {
  try {
    const { amount, courseId, paymentMethodId, registrationId } = req.body;
    const userId = req.user.uid;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid payment amount is required'
      });
    }
    
    if (!courseId) {
      return res.status(400).json({
        success: false,
        error: 'Course ID is required'
      });
    }
    
    if (!registrationId) {
      return res.status(400).json({
        success: false,
        error: 'Registration ID is required'
      });
    }
    
    const result = await paymentFacade.payForCourse(
      amount,
      userId,
      courseId,
      paymentMethodId,
      registrationId
    );
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error in processCoursePayment controller:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process course payment'
    });
  }
};

/**
 * Process a tip payment
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const processTipPayment = async (req, res) => {
  try {
    const { amount, trainerId, paymentIntentId, sessionId } = req.body;
    const userId = req.user.uid;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid payment amount is required'
      });
    }
    
    if (!trainerId) {
      return res.status(400).json({
        success: false,
        error: 'Trainer ID is required'
      });
    }
    
    if (!paymentIntentId) {
      return res.status(400).json({
        success: false,
        error: 'Payment intent ID is required'
      });
    }
    
    // Prepare payment details for the strategy
    const paymentDetails = {
      paymentIntentId,
      amount,
      userId,
      trainerId,
      sessionId
    };
    
    const result = await paymentFacade.sendTip(paymentDetails);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error in processTipPayment controller:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process tip payment'
    });
  }
};

/**
 * Create a payment intent for tips
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const createTipPaymentIntent = async (req, res) => {
  try {
    const { amount } = req.body;
    const userId = req.user.uid;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid payment amount is required'
      });
    }
    
    // Create payment intent options
    const paymentIntentOptions = {
      amount,
      currency: 'usd',
      // Configure for on-session payment
      setup_future_usage: 'on_session',
      // Pass user ID as metadata
      metadata: {
        userId
      }
    };
    
    // Create the payment intent
    const paymentIntent = await createPaymentIntent(paymentIntentOptions);
    
    // Create a setup intent to save the new payment method
    let setupIntent = null;
    try {
      setupIntent = await createSetupIntent({
        usage: 'on_session',
        metadata: {
          userId
        }
      });
    } catch (setupError) {
      console.error('Error creating setup intent (non-critical):', setupError);
      // Don't block the main flow, setup intent is only for saving cards
    }
    
    // Build the response
    const response = {
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    };
    
    // Add setup intent client secret if created successfully
    if (setupIntent) {
      response.setupIntentSecret = setupIntent.client_secret;
    }
    
    return res.status(200).json(response);
  } catch (error) {
    console.error('Error creating payment intent:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create payment intent'
    });
  }
};

/**
 * Create a payment intent for session registration
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const createSessionPaymentIntent = async (req, res) => {
  try {
    const { amount, registrationId } = req.body;
    const userId = req.user.uid;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid payment amount is required'
      });
    }
    
    if (!registrationId) {
      return res.status(400).json({
        success: false,
        error: 'Registration ID is required'
      });
    }
    
    // Create payment intent options
    const paymentIntentOptions = {
      amount,
      currency: 'usd',
      // Configure for on-session payment
      setup_future_usage: 'on_session',
      // Pass user ID and registration ID as metadata
      metadata: {
        userId,
        registrationId,
        type: 'session_registration'
      }
    };
    
    // Create the payment intent
    const paymentIntent = await createPaymentIntent(paymentIntentOptions);
    
    // Build the response
    const response = {
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    };
    
    return res.status(200).json(response);
  } catch (error) {
    console.error('Error creating payment intent for session:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create payment intent'
    });
  }
};

/**
 * Confirm payment for session registration
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const confirmSessionPayment = async (req, res) => {
  try {
    const { registrationId, paymentIntentId } = req.body;
    const userId = req.user.uid;
    
    if (!registrationId) {
      return res.status(400).json({
        success: false,
        error: 'Registration ID is required'
      });
    }
    
    if (!paymentIntentId) {
      return res.status(400).json({
        success: false,
        error: 'Payment intent ID is required'
      });
    }
    
    // Get registration to determine session ID and payment amount
    const registrationRef = db.collection('session_registrations').doc(registrationId);
    const registrationDoc = await registrationRef.get();
    
    if (!registrationDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Registration not found'
      });
    }
    
    const registration = registrationDoc.data();
    
    if (registration.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'You can only confirm your own registration payments'
      });
    }
    
    // Process payment through PaymentFacade
    const result = await paymentFacade.payForCourse(
      registration.paymentAmount,
      userId,
      registration.sessionId,
      paymentIntentId,
      registrationId
    );
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    // Update registration status to confirmed
    await registrationRef.update({
      status: 'confirmed',
      paymentId: result.paymentId || paymentIntentId,
      updatedAt: new Date()
    });
    
    return res.status(200).json({
      success: true,
      registration: {
        ...registration,
        status: 'confirmed',
        paymentId: result.paymentId || paymentIntentId
      }
    });
  } catch (error) {
    console.error('Error confirming session payment:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to confirm payment'
    });
  }
}; 
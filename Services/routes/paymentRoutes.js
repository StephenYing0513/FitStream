import express from 'express';
import { processCoursePayment, processTipPayment, createTipPaymentIntent, createSessionPaymentIntent, confirmSessionPayment } from '../controllers/paymentController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply auth middleware to all payment routes
router.use(authMiddleware);

// Course payment route
router.post('/courses', processCoursePayment);

// Tip payment route
router.post('/tips', processTipPayment);

// Create tip payment intent route
router.post('/tips/create-intent', createTipPaymentIntent);

// Create session payment intent route
router.post('/sessions/create-intent', createSessionPaymentIntent);

// Confirm session payment route
router.post('/sessions/confirm', confirmSessionPayment);

export default router; 
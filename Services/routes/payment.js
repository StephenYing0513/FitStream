import express from 'express';
import requireAuth from '../middleware/requireAuth.js';
import { processCoursePayment, processTipPayment } from '../controllers/paymentController.js';

const router = express.Router();

// Apply authentication middleware to all payment routes
router.use(requireAuth);

// Route for course payments
router.post('/courses', processCoursePayment);

// Route for tip payments
router.post('/tips', processTipPayment);

export default router; 
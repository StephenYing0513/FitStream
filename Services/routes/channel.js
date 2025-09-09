import express from 'express';
import requireAuth from '../middleware/requireAuth.js';
import { createChannel } from '../controllers/channelController.js';

const router = express.Router();

// Apply authentication middleware to all channel routes
router.use(requireAuth);

// Route to create or get existing channel for authenticated user
router.post('/createChannel', createChannel);

export default router; 
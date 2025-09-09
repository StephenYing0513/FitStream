import express from 'express';
import requireAuth from '../middleware/requireAuth.js';
import { createMessage, getAllMessages } from "../controllers/xxxController.js";

const router = express.Router();

router.use(requireAuth);

router.post('/messages', createMessage);
router.get('/messages', getAllMessages);

export default router;

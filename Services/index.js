// Load environment variables first
import dotenv from 'dotenv';
dotenv.config();

import express from "express";
import http from "http";
import channelRoutes from './routes/channel.js';
import paymentRoutes from './routes/paymentRoutes.js';
import cors from 'cors';
// Log to verify environment variables are loaded
console.log('AWS Region:', process.env.AWS_REGION);
console.log('AWS Key Status:', process.env.AWS_ACCESS_KEY ? 'Available' : 'Missing');
console.log('AWS Secret Status:', process.env.AWS_SECRET_ACCESS_KEY ? 'Available' : 'Missing');
console.log('Stripe Key Status:', process.env.STRIPE_SECRET_KEY ? 'Available' : 'Missing');

const app = express();
const PORT = process.env.PORT || 3000;
// allow requests from any origin
app.use(cors({
    origin: '*'
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add health check endpoint (no auth required)
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        message: 'Server is running'
    });
});

// Routes
app.use('/api', channelRoutes);
app.use('/api/payments', paymentRoutes);

// Create server
const server = http.createServer(app);

// Run server
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
    console.log(`Health check endpoint: http://localhost:${PORT}/api/health`);
});
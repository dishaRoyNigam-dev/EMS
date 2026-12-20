import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

// Liveness + DB readiness (use for load-balancer / uptime checks)
router.get('/', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    success: dbUp,
    message: dbUp ? 'EMS API is healthy' : 'Database not connected',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

export default router;

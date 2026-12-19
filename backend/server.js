import app from './src/app.js';
import connectDB from './src/config/db.js';
import env from './src/config/env.js';
import { startTaskReminders } from './src/jobs/taskReminder.js';

const start = async () => {
  try {
    await connectDB();
    startTaskReminders();   // ← ADD
    app.listen(env.PORT, () => {
      console.log(`🚀 Server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('❌ Server failed to start:', err.message);
    process.exit(1);
  }
};

start();
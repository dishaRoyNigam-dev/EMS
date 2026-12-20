import app from './src/app.js';
import env from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { startTaskReminders, stopTaskReminders } from './src/jobs/taskReminder.js';

let server;

const start = async () => {
  await connectDB();
  startTaskReminders();
  server = app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT} (${env.NODE_ENV}, TZ=${env.APP_TIMEZONE})`);
  });
};

const shutdown = async (signal) => {
  console.log(`${signal} received — shutting down gracefully`);
  stopTaskReminders();
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  try {
    if (server) await new Promise((r) => server.close(r));
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
};

['SIGTERM', 'SIGINT'].forEach((s) => process.on(s, () => shutdown(s)));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  shutdown('uncaughtException');
});

start().catch((err) => {
  console.error('Server failed to start:', err.message);
  process.exit(1);
});

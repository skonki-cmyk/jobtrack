const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const { port, mongoUri } = require('./config/env');

async function start() {
  await connectDB(mongoUri);
  const server = app.listen(port, () => console.log(`API listening on http://localhost:${port}`));

  // Graceful shutdown: stop accepting requests, then close the DB connection.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error(`Failed to start: ${err.message}`);
  process.exit(1);
});

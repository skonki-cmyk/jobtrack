const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

const { nodeEnv, clientOrigin } = require('./config/env');
const applicationRoutes = require('./routes/applicationRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// The Express app is exported without calling listen() so tests can use it directly.
const app = express();

app.use(helmet());
app.use(cors({ origin: clientOrigin }));
if (nodeEnv !== 'test') app.use(morgan('dev'));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use('/api/applications', applicationRoutes);

// In production, serve the built React app from the same server.
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (nodeEnv === 'production' && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;

require('dotenv').config();

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jobtrack',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

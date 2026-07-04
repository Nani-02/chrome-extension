const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from parent directory if present, otherwise local
dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/trackwise',
  JWT_SECRET: process.env.JWT_SECRET || 'supersecretjwtkeychangeinproduction12345',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  NODE_ENV: process.env.NODE_ENV || 'development'
};

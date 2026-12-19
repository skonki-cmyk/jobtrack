const { nodeEnv } = require('../config/env');

// Central error handler. Every failure leaves the API in one shape:
//   { "error": { "message": "...", "details": { field: "..." } } }
// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (err.name === 'ValidationError' && err.errors) {
    // Mongoose schema validation (second line of defence behind our validators)
    status = 400;
    message = 'Validation failed';
    details = Object.fromEntries(Object.entries(err.errors).map(([k, e]) => [k, e.message]));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'A record with these values already exists';
  }

  if (status >= 500) {
    if (nodeEnv !== 'test') console.error(err);
    if (nodeEnv === 'production') message = 'Internal server error'; // never leak internals
  }

  res.status(status).json({ error: { message, ...(details && { details }) } });
};

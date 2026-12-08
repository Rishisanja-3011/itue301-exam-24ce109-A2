module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(({ path, kind }) => {
      return kind === 'required' ? `${path} is required.` : `${path} has an invalid value.`;
    });
    return res.status(400).json({ success: false, message: 'Validation failed.', errors });
  }
  if (error.name === 'CastError' || error.status === 400) {
    return res.status(400).json({ success: false, message: 'Invalid request data.' });
  }
  if (error.code === 11000) {
    const key = error.keyPattern || {};
    const message = key.email ? 'Email already registered.' :
      key.timeSlot ? 'That time slot is already booked.' : 'A duplicate record already exists.';
    return res.status(409).json({ success: false, message });
  }

  console.error(error);
  return res.status(500).json({ success: false, message: 'An unexpected server error occurred.' });
};

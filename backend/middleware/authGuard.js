const jwt = require('jsonwebtoken');

module.exports = function authGuard(req, res, next) {
  const token = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') || '')?.[1];
  try {
    const { id, role, doctorId } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id, role };
    if (role === 'doctor' && doctorId) req.user.doctorId = doctorId;
  } catch {
    return res.status(401).json({ success: false, message: 'Please sign in again.' });
  }
  next();
};

const jwt  = require('jsonwebtoken');
const { pool } = require('./db');

const SECRET = process.env.JWT_SECRET || 'urbanpool_secret';

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer '))
    return res.status(401).json({ error: 'No token provided.' });

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, SECRET);
    req.userId   = payload.userId;
    req.userRole = payload.role;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

function adminOnly(req, res, next) {
  if (req.userRole !== 'admin')
    return res.status(403).json({ error: 'Admin access required.' });
  next();
}

function driverOnly(req, res, next) {
  if (req.userRole !== 'driver' && req.userRole !== 'admin')
    return res.status(403).json({ error: 'Driver access required.' });
  next();
}

module.exports = { authMiddleware, adminOnly, driverOnly, SECRET };

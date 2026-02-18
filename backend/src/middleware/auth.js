import { verifyJwt } from '../lib/jwt.js';

export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const tokenFromHeader = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;
  const tokenFromQuery = typeof req.query.token === 'string' ? req.query.token : null;
  const token = tokenFromHeader || tokenFromQuery;

  if (!token) return res.status(401).json({ error: 'Missing bearer token' });

  const payload = verifyJwt(token);

  if (!payload) return res.status(401).json({ error: 'Invalid token' });

  req.auth = payload;
  next();
};

export const requireRole = (role) => (req, res, next) => {
  if (!req.auth || req.auth.role !== role) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
};

import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Middleware to protect routes that require authentication.
 * It verifies the JWT token from the Authorization header.
 */
export const protect = async (req, res, next) => {
  console.log(`[Protect] Middleware entered for: ${req.method} ${req.originalUrl}`);
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];
      console.log('[Protect] Token found in header.');

      // Verify token
      const decoded = jwt.verify(token, JWT_SECRET);
      console.log('[Protect] Token decoded successfully:', decoded);

      // Attach user to the request object
      req.user = decoded; 

      next();
    } catch (error) {
      console.error('[Protect] Token verification failed:', error.message);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    console.log('[Protect] No token found in authorization header.');
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

/**
 * Middleware for role-based authorization.
 * @param  {...String} roles - List of roles that are allowed to access the route.
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Forbidden. User role '${req.user?.role}' is not authorized to access this route.` 
      });
    }
    next();
  };
};

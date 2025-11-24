import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { createUser, findUserByUsername } from '../models/userModel.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Generates a JWT for a given user.
 * @param {number} id - The user's ID.
 * @param {string} role - The user's role.
 * @returns {string} The generated JWT.
 */
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

/**
 * Handles user registration.
 * POST /api/auth/register
 */
export const register = async (req, res, next) => {
  const { username, password, role = 'client' } = req.body;

  // Basic validation
  if (!username || !password) {
    return res.status(400).json({ message: 'Please provide username and password.' });
  }

  const allowedRoles = ['admin', 'supervisor', 'agent', 'client'];
  if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified.' });
  }

  try {
    // Check if user already exists
    const existingUser = await findUserByUsername(username);
    if (existingUser) {
      return res.status(409).json({ message: 'Username already taken.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user in database
    const result = await createUser(username, hashedPassword, role);

    res.status(201).json({
      message: 'User registered successfully.',
      userId: result.insertId,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handles user login.
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Please provide username and password.' });
  }

  try {
    // Find user by username
    const user = await findUserByUsername(username);

    // Check if user exists and password is correct
    if (user && (await bcrypt.compare(password, user.password))) {
      // Generate token
      const token = generateToken(user.id, user.role);

      res.status(200).json({
        message: 'Login successful.',
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
        },
      });
    } else {
      // Use a generic message to avoid telling attackers which field is wrong
      res.status(401).json({ message: 'Invalid credentials.' });
    }
  } catch (error) {
    next(error);
  }
};

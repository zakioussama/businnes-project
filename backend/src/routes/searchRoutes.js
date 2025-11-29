import express from 'express';
import { globalSearch } from '../controllers/searchController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All search routes are protected and require authentication
router.use(protect);

// Handle GET requests to /api/search
router.route('/').get(globalSearch);

export default router;

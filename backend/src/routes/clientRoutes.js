import express from 'express';
import {
  createClient,
  getAllClients,
  getClientById,
  updateClient,
  deleteClient,
} from '../controllers/clientController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Apply authentication to all client routes
router.use(protect);

// Define routes with role-based authorization
router
  .route('/')
  .post(authorize('admin', 'supervisor', 'agent'), createClient)
  .get(authorize('admin', 'supervisor', 'agent'), getAllClients);

router
  .route('/:id')
  .get(authorize('admin', 'supervisor', 'agent'), getClientById)
  .put(authorize('admin', 'supervisor'), updateClient)
  .delete(authorize('admin'), deleteClient);

export default router;

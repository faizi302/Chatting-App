// routes/userRoutes.js (Add this new file or modify if exists)
import express from 'express';
import { createOrGetUser, getAllUsers, getUserById, updateUser } from '../controllers/userController.js';

const router = express.Router();

router.post('/', createOrGetUser);
router.get('/', getAllUsers);
router.get('/:id', getUserById);
router.put('/:id', updateUser);

export default router;
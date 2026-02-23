// roomRoutes.js (Assuming this exists; add the PUT route)
import express from 'express';
import { createOrGetRoom, getUserRooms, updateRoom } from '../controllers/roomController.js';

const router = express.Router();

router.post('/', createOrGetRoom);
router.get('/user/:userId', getUserRooms);
router.put('/:id', updateRoom); // New PUT route

export default router;
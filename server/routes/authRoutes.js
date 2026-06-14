import express from 'express';
import { registerUser, loginUser, getUserProfile } from '../controllers/authController.js';
import auth from '../middleware/auth.js';

const authRouter = express.Router();

authRouter.post('/register', registerUser);
authRouter.post('/login', loginUser);
authRouter.get('/profile', auth, getUserProfile);

export default authRouter;
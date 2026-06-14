import jwt from 'jsonwebtoken';
import User from '../models/User.js'; // apne model ka sahi path likho

const auth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // ✅ FIX: DB se poora user fetch karo taaki req.user._id available ho
        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found' });
        }

        req.user = user; // ab req.user._id, req.user.email sab kuch available hai
        next();
    } catch (error) {
        console.error('Error in auth middleware:', error.message);
        return res.status(401).json({ success: false, message: 'Invalid token' });
    }
}

export default auth;
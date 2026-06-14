import bcrypt from 'bcrypt';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

// Generate JWT token
const generateToken = (user) => {
    // accept a user document and sign with its id and email
    return jwt.sign({ id: user._id?.toString?.() || user.id || user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// Register user
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
        }

        //  check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists with this email' });
        }
        // hash password
        const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));

        // create user
        const user = await User.create({ name, email, password: hashedPassword });

        // generate token
        const token = generateToken(user);

        // return token and basic user info (omit password)
        res.status(201).json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, plan: user.plan, analysisCount: user.analysisCount } });

    } catch (error) {
        console.error('Error in registerUser:', error);
        return res.status(500).json({ success: false, message: 'Error occurred while registering user' });
    }

}

// Login user
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        // Find user by email
        const existingUser = await User.findOne({ email });
        if (!existingUser) {
            return res.status(400).json({ success: false, message: 'Invalid email or password' });
        }
        // verify password
        const isMatch = await bcrypt.compare(password, existingUser.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid email or password' });
        }
        // generate token
        const token = generateToken(existingUser);

        // return token and basic user info
        res.status(200).json({ success: true, token, user: { id: existingUser._id, name: existingUser.name, email: existingUser.email, plan: existingUser.plan, analysisCount: existingUser.analysisCount } });

    } catch (error) {
        console.error('Error in loginUser:', error);
        return res.status(500).json({ success: false, message: 'Error occurred while logging in user' });
    }
}

// Get user profile 
export const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.status(200).json({ success: true, user });
    } catch (error) {
        console.error('Error in getUserProfile:', error.message);
        return res.status(500).json({ success: false, message: 'Error occurred while fetching user profile' });
    }
};

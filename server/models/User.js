import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    analysisCount: { type: Number, default: 0 },
    lastAnalysisAt: { type: Date, default: null },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
export default User;
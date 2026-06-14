import mongoose from "mongoose";

// Simple rate-limited logger to reduce repeated terminal noise
const _lastLogAt = new Map();
function rateLog(level, key, msg, ttl = 5000) {
    try {
        const now = Date.now();
        const last = _lastLogAt.get(key) || 0;
        if (now - last > ttl) {
            _lastLogAt.set(key, now);
            if (level === 'error') console.error(msg);
            else if (level === 'warn') console.warn(msg);
            else console.log(msg);
        }
    } catch (e) {
        console.log(msg);
    }
}

const connectDB = async () => {
    mongoose.connection.on("connected", () => rateLog('log', 'mongo:connected', 'MongoDB connected successfully', 10000));

    mongoose.connection.on("error", (err) => {
        const code = err && err.code ? err.code : 'unknown';
        rateLog('error', `mongo:error:${code}`, `MongoDB connection error: ${err && err.message ? err.message : err}`, 5000);
    });

    // Do not spam a 'disconnected' message; just schedule reconnect silently
    mongoose.connection.on("disconnected", () => {
        scheduleReconnect();
    });

    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/seo-rank";

    // retry/backoff helpers
    const MAX_RETRIES = 10;
    const MAX_DELAY = 30000; // 30s
    if (typeof connectDB._retryCount === 'undefined') connectDB._retryCount = 0;

    const scheduleReconnect = () => {
        if (connectDB._retryCount >= MAX_RETRIES) {
            rateLog('error', 'mongo:retries:exhausted', `Reached max MongoDB reconnect attempts (${MAX_RETRIES}). Will keep trying in background.`, 60000);
            connectDB._retryCount = 0; // reset so background tries continue
        }
        const delay = Math.min(MAX_DELAY, 1000 * Math.pow(2, connectDB._retryCount));
        connectDB._retryCount += 1;
        setTimeout(() => {
            attemptConnect().catch(() => { });
        }, delay);
        rateLog('log', 'mongo:reconnect:scheduled', `Scheduling MongoDB reconnect attempt #${connectDB._retryCount} in ${delay}ms`, 5000);
    };

    const attemptConnect = async () => {
        try {
            await mongoose.connect(uri);
        } catch (err) {
            const code = err && err.code ? err.code : 'unknown';
            rateLog('error', `mongo:connectfail:${code}`, `Failed to connect to MongoDB: ${err && err.message ? err.message : err}`, 5000);
            scheduleReconnect();
        }
    };

    // Initial connect attempt
    await attemptConnect();
}

export default connectDB;
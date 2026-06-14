import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import dns from 'dns';
import connectDB from './config/db.js';
import authRouter from './routes/authRoutes.js';
import rankRouter from './routes/rankRoutes.js';
import analysisRouter from './routes/analysisRoutes.js';
import { startRankTrackingCron } from './cron/rankTrackingCron.js';

// Set reliable public DNS servers before any DB/network lookups
try {
    dns.setServers(["1.1.1.1", "8.8.8.8"]);
} catch (e) {
    console.warn('Could not set custom DNS servers; using system defaults');
}
  
// concise process-level handlers to avoid long internal stack traces in terminal
process.on('uncaughtException', (err) => {
    try { console.error('Uncaught exception:', err && err.message ? err.message : err); } catch (e) { console.error('Uncaught exception'); }
});
process.on('unhandledRejection', (reason) => {
    try { console.error('Unhandled rejection:', reason && reason.message ? reason.message : reason); } catch (e) { console.error('Unhandled rejection'); }
});

// Initialize DB (skip when SKIP_DB=1) and handle rejections to avoid uncaught promise crashes
if (process.env.SKIP_DB !== '1') {
    connectDB().catch((err) => {
        try { console.error('Failed to initialize DB:', err && err.message ? err.message : err); } catch (e) { console.error('Failed to initialize DB'); }
    });
} else {
    console.log('Skipping DB initialization (SKIP_DB=1)');
}

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Server is running');
});
app.use("/api/auth", authRouter);
app.use("/api/rank", rankRouter);
app.use("/api/analysis", analysisRouter);

// Start cron jobs
startRankTrackingCron();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
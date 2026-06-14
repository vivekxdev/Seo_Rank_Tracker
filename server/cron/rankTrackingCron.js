import cron from "node-cron";
import KeywordTracking from "../models/keywordTracking.js";
import { trackKeyword } from "../services/keywordTracking.js"; // ✅ fixed path & export name

// Schedule the cron job to run every 24 hours at midnight
export function startRankTrackingCron() {
    cron.schedule('0 0 * * *', async () => {
        console.log("Starting daily rank tracking...");
        try {
            const activeTrackings = await KeywordTracking.find({ active: true });
            for(const tracking of activeTrackings) {
                tracking.status = "checking"; // ✅ matches your schema enum
                await tracking.save();

                await trackKeyword(tracking); // ✅ fixed function name
                // delay between checks to avoid rate limiting
                await new Promise((r) => setTimeout(r, 10000 + Math.random() * 5000));
            }
        } catch (error) {
            console.error("Error occurred while tracking keyword ranks:", error);
        }
    });
    console.log("Rank tracking cron job scheduled.");
}
import mongoose from "mongoose";

const issueSchema = new mongoose.Schema({
    message: { type: String, required: true },
    category: { type: String, enum: ["seo", "performance", "accessibility", "bestPractices"], required: true },
    recommendation: { type: String, required: true },
    severity: { type: String, enum: ["critical", "warning", "info"], required: true },
}, { _id: false });

const AnalysisSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    url: { type: String, required: true },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    categories: {
        seo: { type: Number, default: 0 },
        performance: { type: Number, default: 0 },
        accessibility: { type: Number, default: 0 },
        bestPractices: { type: Number, default: 0 },
    },
    metaData: {
        title: { type: String, default: "" },
        description: { type: String, default: "" },
        canonical: { type: String, default: "" },
        robots: { type: String, default: "" },
        ogTitle: { type: String, default: "" },
        ogDescription: { type: String, default: "" },
        ogImage: { type: String, default: "" },
        twitterCard: { type: String, default: "" },
        viewport: { type: String, default: "" },
        charset: { type: String, default: "" },
    },
    headings: {
        h1: { type: Number, default: 0 },
        h2: { type: Number, default: 0 },
        h3: { type: Number, default: 0 },
        h4: { type: Number, default: 0 },
        h5: { type: Number, default: 0 },
        h6: { type: Number, default: 0 },
        h1Texts: [{ type: String }],
    },
    links: {
        internal: { type: Number, default: 0 },
        external: { type: Number, default: 0 },
        broken: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
    },
    images: {
        total: { type: Number, default: 0 },
        missingAlt: { type: Number, default: 0 },
        withAlt: { type: Number, default: 0 },
    },
    keywords: [{
        word: String,
        count: Number,
        density: Number,
    }],
    issues: [issueSchema],
    loadTime: { type: Number, default: 0 },
    pageSize: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    // FIX: Added "processing" to enum — controller uses this status but model didn't allow it
    status: { type: String, enum: ["pending", "processing", "completed", "failed"], default: "pending" },
}, { timestamps: true });

const Analysis = mongoose.model("Analysis", AnalysisSchema);
export default Analysis;
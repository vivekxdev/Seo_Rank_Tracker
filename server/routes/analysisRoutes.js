import express from "express";
import { analyzeURL, getAnalysis, getAllAnalyses, deleteAnalysis } from "../controllers/analysisController.js";
import auth from "../middleware/auth.js";

const analysisRouter = express.Router();

analysisRouter.post("/analyze", auth, analyzeURL);
analysisRouter.get("/list", auth, getAllAnalyses);
analysisRouter.get("/:id", auth, getAnalysis);
analysisRouter.delete("/:id", auth, deleteAnalysis);

export default analysisRouter;
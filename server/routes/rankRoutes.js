import express from "express";
import auth from "../middleware/auth.js";
import { addKeyword, getKeywords, getKeyword, deleteKeyword, refreshKeyword, toggleKeyword } from "../controllers/rankController.js";


const rankRouter = express.Router();

rankRouter.post('/add', auth, addKeyword);
rankRouter.get('/list', auth, getKeywords);
rankRouter.get('/:id', auth, getKeyword);
rankRouter.delete('/:id', auth, deleteKeyword);
rankRouter.post('/:id/refresh', auth, refreshKeyword);
rankRouter.post('/:id/toggle', auth, toggleKeyword);

export default rankRouter;
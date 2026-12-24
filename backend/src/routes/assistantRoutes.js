import { Router } from "express";
import { chatWithAssistant, getAssistantStatus } from "../controllers/assistantController.js";

const router = Router();

router.get("/status", getAssistantStatus);
router.post("/chat", chatWithAssistant);

export default router;

import { Router } from "express";
import authRoutes from "./auth.routes.js";

const router = Router();

// A simple route to check that the server is alive
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Beit API is running",
  });
});

router.use("/auth", authRoutes); // /api/auth/...

export default router;
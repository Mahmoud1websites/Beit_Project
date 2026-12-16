import { Router } from "express";

const router = Router();

// A simple route to check that the server is alive
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Beit API is running",
  });
});

export default router;
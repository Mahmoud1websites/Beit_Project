import { Router } from "express";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import adminRoutes from "./admin.routes.js";
import publicRoutes from "./public.routes.js";
import technicianTicketRoutes from "./technicianTicket.routes.js";

const router = Router();

// A simple route to check that the server is alive
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Beit API is running",
  });
});

router.use("/public", publicRoutes); // /api/public/...
router.use("/auth", authRoutes); // /api/auth/...
router.use("/users", userRoutes); // /api/users/...
router.use("/tickets", technicianTicketRoutes); // /api/tickets/... before tenant ticket routes
router.use("/admin", adminRoutes); // /api/admin/...

export default router;
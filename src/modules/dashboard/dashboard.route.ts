import express from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import { DashboardController } from "./dashboard.controller.js";

const router = express.Router();

// Every dashboard endpoint requires a verified Better Auth session.
router.use(requireAuth);

// Shared profile (all signed-in roles).
router.get("/profile", DashboardController.getProfile);
router.patch("/profile", DashboardController.updateProfile);

/* --------------------------------- Admin --------------------------------- */
const adminOnly = requireRole("admin");

router.get("/admin/stats", adminOnly, DashboardController.getAdminStats);
router.get("/admin/managers", adminOnly, DashboardController.getStoreManagers);
router.patch("/admin/managers/:id/status", adminOnly, DashboardController.setManagerActive);
router.patch("/admin/managers/:id/store", adminOnly, DashboardController.assignManagerStore);
router.get("/admin/branches", adminOnly, DashboardController.getBranches);
router.get("/admin/transactions", adminOnly, DashboardController.getTransactions);

/* ----------------------------- Store Manager ----------------------------- */
const managerOnly = requireRole("store-manager");

router.get("/manager/stats", managerOnly, DashboardController.getManagerStats);
router.get("/manager/products", managerOnly, DashboardController.getManagerProducts);
router.post("/manager/products", managerOnly, DashboardController.createManagerProduct);
router.patch("/manager/products/:id", managerOnly, DashboardController.updateManagerProduct);
router.delete("/manager/products/:id", managerOnly, DashboardController.deleteManagerProduct);
router.get("/manager/orders", managerOnly, DashboardController.getManagerOrders);
router.patch("/manager/orders/:id/status", managerOnly, DashboardController.updateManagerOrderStatus);

/* -------------------------------- Customer ------------------------------- */
const customerOnly = requireRole("customer");

router.get("/customer/stats", customerOnly, DashboardController.getCustomerStats);
router.get("/customer/orders", customerOnly, DashboardController.getCustomerOrders);
router.patch("/customer/orders/:id/cancel", customerOnly, DashboardController.cancelCustomerOrder);

export const DashboardRoutes = router;

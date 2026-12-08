
import { Router } from "express";

import {
  getLandlordPaymentProfile,
  updateLandlordPaymentProfile,
  getTenantPaymentDetails,
  submitPayment,
  getPendingVerifications,
  verifyManualPayment,
  rejectManualPayment,
  getPaymentHistory,
  getLandlordSummary,
  getAllPayments,
  getAdminSummary,
} from "../controllers/paymentController.js";

import { verifyToken } from "../middleware/auth.js";
import { authorizeRoles } from "../middleware/role.js";
import { getPaymentStatus } from "../controllers/propertyController.js";

const paymentRouter = Router();

// TENANT ROUTES
paymentRouter.get(
  "/status",
  verifyToken,
  authorizeRoles("tenant"),
  getPaymentStatus
);

paymentRouter.get(
  "/history",
  verifyToken,
  authorizeRoles("tenant"),
  getPaymentHistory
);

paymentRouter.get(
  "/tenant-payment-details",
  verifyToken,
  authorizeRoles("tenant"),
  getTenantPaymentDetails
);

paymentRouter.post(
  "/submit",
  verifyToken,
  authorizeRoles("tenant"),
  submitPayment
);

// LANDLORD ROUTES
paymentRouter.get(
  "/payment-profile",
  verifyToken,
  authorizeRoles("landlord"),
  getLandlordPaymentProfile
);

paymentRouter.put(
  "/payment-profile",
  verifyToken,
  authorizeRoles("landlord"),
  updateLandlordPaymentProfile
);

paymentRouter.get(
  "/pending-verification",
  verifyToken,
  authorizeRoles("landlord"),
  getPendingVerifications
);

paymentRouter.patch(
  "/verify/:id",
  verifyToken,
  authorizeRoles("landlord"),
  verifyManualPayment
);

paymentRouter.patch(
  "/reject/:id",
  verifyToken,
  authorizeRoles("landlord"),
  rejectManualPayment
);

paymentRouter.get(
  "/landlord-summary",
  verifyToken,
  authorizeRoles("landlord"),
  getLandlordSummary
);

// ADMIN ROUTES
paymentRouter.get(
  "/all",
  verifyToken,
  authorizeRoles("admin"),
  getAllPayments
);

paymentRouter.get(
  "/admin-summary",
  verifyToken,
  authorizeRoles("admin"),
  getAdminSummary
);

export default paymentRouter;

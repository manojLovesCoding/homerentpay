
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    landlord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    // UPI or direct bank transfer
    paymentMethod: {
      type: String,
      enum: ["upi", "bank_transfer"],
    },

    // UPI transaction ID or bank UTR number
    transactionReference: {
      type: String,
      trim: true,
    },

    // Optional payment screenshot / proof URL
    proofUrl: {
      type: String,
      default: "",
    },

    // Payment verification status
    status: {
      type: String,
      enum: [
        "created",
        "pending_verification",
        "paid",
        "rejected",
        "failed",
      ],
      default: "pending_verification",
    },

    // Landlord who verified the payment
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      default: "",
      trim: true,
    },

    currency: {
      type: String,
      default: "INR",
    },

    paidAt: {
      type: Date,
      default: null,
    },

    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },

    year: {
      type: Number,
      required: true,
    },

    // Legacy Razorpay fields.
    // Retained temporarily for existing payment records.
    orderId: {
      type: String,
      default: undefined,
    },

    paymentId: {
      type: String,
      default: "",
    },

    signature: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent multiple active verification submissions
// for the same tenant, property and billing month.
paymentSchema.index(
  {
    tenant: 1,
    property: 1,
    month: 1,
    year: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "pending_verification",
    },
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;


import mongoose from "mongoose";

const landlordPaymentProfileSchema = new mongoose.Schema(
  {
    landlord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    upiId: {
      type: String,
      trim: true,
      default: "",
    },

    accountHolderName: {
      type: String,
      trim: true,
      default: "",
    },

    bankName: {
      type: String,
      trim: true,
      default: "",
    },

    // Encrypted account number. Excluded from queries by default.
    accountNumber: {
      type: String,
      trim: true,
      default: "",
      select: false,
    },

    ifscCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

const LandlordPaymentProfile = mongoose.model(
  "LandlordPaymentProfile",
  landlordPaymentProfileSchema,
);

export default LandlordPaymentProfile;

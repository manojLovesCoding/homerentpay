import mongoose from "mongoose";
import Property from "../models/Property.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import LandlordPaymentProfile from "../models/LandlordPaymentProfile.js";
import { getUnpaidMonths } from "../utils/rent.js";
import { encryptValue, decryptValue } from "../utils/encryption.js";

// --------------------------------------------------
// LANDLORD: GET PAYMENT PROFILE
// --------------------------------------------------
export const getLandlordPaymentProfile = async (req, res) => {
  try {
    const profile = await LandlordPaymentProfile.findOne({
      landlord: req.user.id,
    }).select("+accountNumber");

    const responseProfile = profile
      ? {
          ...profile.toObject(),
          accountNumber: decryptValue(profile.accountNumber),
        }
      : {
          upiId: "",
          accountHolderName: "",
          bankName: "",
          accountNumber: "",
          ifscCode: "",
        };

    res.status(200).json({
      success: true,
      profile: responseProfile,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// LANDLORD: CREATE OR UPDATE PAYMENT PROFILE
// --------------------------------------------------
export const updateLandlordPaymentProfile = async (req, res) => {
  try {
    let { upiId, accountHolderName, bankName, accountNumber, ifscCode } =
      req.body;

    upiId = String(upiId || "").trim();
    accountHolderName = String(accountHolderName || "").trim();
    bankName = String(bankName || "").trim();
    accountNumber = String(accountNumber || "").replace(/\s/g, "");
    ifscCode = String(ifscCode || "")
      .trim()
      .toUpperCase();

    if (upiId && !/^[\w.-]+@[\w.-]+$/.test(upiId)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid UPI ID",
      });
    }

    if (accountNumber && !/^\d{9,18}$/.test(accountNumber)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid bank account number",
      });
    }

    if (ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid IFSC code",
      });
    }

    const encryptedAccountNumber = encryptValue(accountNumber);

    const profile = await LandlordPaymentProfile.findOneAndUpdate(
      { landlord: req.user.id },
      {
        $set: {
          upiId,
          accountHolderName,
          bankName,
          accountNumber: encryptedAccountNumber,
          ifscCode,
          isActive: true,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).select("+accountNumber");

    res.status(200).json({
      success: true,
      message: "Payment details saved successfully",
      profile: {
        ...profile.toObject(),
        accountNumber: decryptValue(profile.accountNumber),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// TENANT: GET ASSIGNED LANDLORD PAYMENT DETAILS
// --------------------------------------------------
export const getTenantPaymentDetails = async (req, res) => {
  try {
    const { propertyId } = req.query;

    if (!propertyId || !mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({
        success: false,
        message: "A valid property ID is required",
      });
    }

    const property = await Property.findOne({
      _id: propertyId,
      tenant: req.user.id,
      status: "rented",
    });

    if (!property) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this property",
      });
    }

    const profile = await LandlordPaymentProfile.findOne({
      landlord: property.landlord,
      isActive: true,
    }).select("+accountNumber upiId accountHolderName bankName ifscCode");

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "The landlord has not added payment details yet",
      });
    }

    const landlord = await User.findById(property.landlord).select("name");

    res.status(200).json({
      success: true,
      property: {
        id: property._id,
        title: property.title,
        rent: property.rent,
      },
      landlord: {
        name: landlord?.name || "Landlord",
      },
      paymentDetails: {
        upiId: profile.upiId,
        accountHolderName: profile.accountHolderName,
        bankName: profile.bankName,
        accountNumber: decryptValue(profile.accountNumber),
        ifscCode: profile.ifscCode,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// TENANT: SUBMIT DIRECT RENT PAYMENT
// --------------------------------------------------
export const submitPayment = async (req, res) => {
  try {
    const { propertyId, paymentMethod, transactionReference, proofUrl } =
      req.body;

    if (!propertyId || !mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({
        success: false,
        message: "A valid property ID is required",
      });
    }

    if (!["upi", "bank_transfer"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Choose UPI or bank transfer",
      });
    }

    const reference = String(transactionReference || "").trim();

    if (!reference || reference.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid transaction ID or UTR",
      });
    }

    if (proofUrl && String(proofUrl).length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment proof URL",
      });
    }

    const property = await Property.findOne({
      _id: propertyId,
      tenant: req.user.id,
      status: "rented",
    });

    if (!property) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this property",
      });
    }

    // Ensure the landlord has configured the selected payment method.
    const profile = await LandlordPaymentProfile.findOne({
      landlord: property.landlord,
      isActive: true,
    }).select("+accountNumber");

    if (!profile) {
      return res.status(400).json({
        success: false,
        message: "The landlord has not configured payment details",
      });
    }

    if (paymentMethod === "upi" && !profile.upiId) {
      return res.status(400).json({
        success: false,
        message: "The landlord has not added a UPI ID",
      });
    }

    if (
      paymentMethod === "bank_transfer" &&
      (!profile.accountHolderName ||
        !profile.bankName ||
        !profile.accountNumber ||
        !profile.ifscCode)
    ) {
      return res.status(400).json({
        success: false,
        message: "The landlord's bank details are incomplete",
      });
    }

    // The server determines the oldest unpaid billing month.
    const unpaid = await getUnpaidMonths(property, req.user.id);

    if (unpaid.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No pending rent to pay",
      });
    }

    const target = unpaid[0];

    // Do not allow another active submission for this billing month.
    const existingPending = await Payment.findOne({
      tenant: req.user.id,
      property: property._id,
      month: target.month,
      year: target.year,
      status: "pending_verification",
    });

    if (existingPending) {
      return res.status(409).json({
        success: false,
        message:
          "Your payment for this month is already awaiting landlord verification",
        payment: existingPending,
      });
    }

    const payment = await Payment.create({
      tenant: req.user.id,
      landlord: property.landlord,
      property: property._id,
      amount: property.rent,
      paymentMethod,
      transactionReference: reference,
      proofUrl: proofUrl || "",
      status: "pending_verification",
      month: target.month,
      year: target.year,
    });

    res.status(201).json({
      success: true,
      message: "Payment submitted. Awaiting landlord verification.",
      payment,
    });
  } catch (error) {
    // Handles duplicate submissions caught by the MongoDB unique index.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A payment submission already exists for this billing month",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// LANDLORD: GET PAYMENTS AWAITING VERIFICATION
// --------------------------------------------------
export const getPendingVerifications = async (req, res) => {
  try {
    const payments = await Payment.find({
      landlord: req.user.id,
      status: "pending_verification",
    })
      .populate("tenant", "name email phone")
      .populate("property", "title city rent")
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// LANDLORD: APPROVE PAYMENT
// --------------------------------------------------
export const verifyManualPayment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    const payment = await Payment.findOne({
      _id: id,
      landlord: req.user.id,
      status: "pending_verification",
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Pending payment not found",
      });
    }

    // Approval is a manual landlord action after checking the bank account.
    payment.status = "paid";
    payment.paidAt = new Date();
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = new Date();

    await payment.save();

    res.status(200).json({
      success: true,
      message: "Payment approved successfully",
      payment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// LANDLORD: REJECT PAYMENT
// --------------------------------------------------
export const rejectManualPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = String(req.body.reason || "").trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    if (!reason || reason.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason (maximum 500 characters)",
      });
    }

    const payment = await Payment.findOne({
      _id: id,
      landlord: req.user.id,
      status: "pending_verification",
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Pending payment not found",
      });
    }

    payment.status = "rejected";
    payment.rejectionReason = reason;
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = new Date();

    await payment.save();

    res.status(200).json({
      success: true,
      message: "Payment rejected",
      payment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// TENANT: PAYMENT HISTORY
// --------------------------------------------------

export const getPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({
      tenant: req.user.id,
    })
      .populate("tenant", "name email")
      .populate("property", "title")
      .populate("landlord", "name")
      .sort({
        year: -1,
        month: -1,
        createdAt: -1,
      });

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// LANDLORD: DASHBOARD SUMMARY
// --------------------------------------------------
export const getLandlordSummary = async (req, res) => {
  try {
    const landlordId = req.user.id;
    const landlordObjectId = new mongoose.Types.ObjectId(landlordId);

    const date = new Date();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const totalProperties = await Property.countDocuments({
      landlord: landlordId,
    });

    const totalTenants = await User.countDocuments({
      role: "tenant",
      createdBy: landlordId,
      isActive: true,
    });

    const incomeResult = await Payment.aggregate([
      {
        $match: {
          landlord: landlordObjectId,
          status: "paid",
          month,
          year,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const monthlyIncome = incomeResult.length > 0 ? incomeResult[0].total : 0;

    const rentedProperties = await Property.find({
      landlord: landlordId,
      status: "rented",
      tenant: { $ne: null },
    });

    const unpaidPerProperty = await Promise.all(
      rentedProperties.map((property) =>
        getUnpaidMonths(property, property.tenant),
      ),
    );

    const pendingRent = unpaidPerProperty.reduce(
      (sum, months) =>
        sum + months.reduce((total, m) => total + Number(m.amount || 0), 0),
      0,
    );

    const payments = await Payment.find({
      landlord: landlordId,
      status: "paid",
    })
      .populate("tenant", "name email")
      .populate("property", "title")
      .sort({
        paidAt: -1,
        createdAt: -1,
      })
      .limit(10);

    const pendingVerifications = await Payment.find({
      landlord: landlordId,
      status: "pending_verification",
    })
      .populate("tenant", "name email")
      .populate("property", "title")
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      stats: {
        totalProperties,
        totalTenants,
        monthlyIncome,
        pendingRent,
        pendingVerificationCount: pendingVerifications.length,
      },
      payments,
      pendingVerifications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// ADMIN: ALL PAYMENTS
// --------------------------------------------------
export const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("tenant", "name email")
      .populate("property", "title city")
      .populate("landlord", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// ADMIN: DASHBOARD SUMMARY
// --------------------------------------------------
export const getAdminSummary = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    const totalTenants = await User.countDocuments({
      role: "tenant",
    });

    const totalLandlords = await User.countDocuments({
      role: "landlord",
    });

    const totalProperties = await Property.countDocuments();

    const revenueResult = await Payment.aggregate([
      {
        $match: {
          status: "paid",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const revenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

    const pendingPayments = await Payment.countDocuments({
      status: {
        $in: ["created", "pending_verification"],
      },
    });

    const recentPayments = await Payment.find()
      .populate("tenant", "name")
      .populate("property", "title")
      .populate("landlord", "name")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalTenants,
        totalLandlords,
        totalProperties,
        revenue,
        pendingPayments,
      },
      activities: recentPayments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

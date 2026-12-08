import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock3,
  Copy,
  IndianRupee,
  Landmark,
  Loader2,
  ShieldCheck,
  Smartphone,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios.js";

const PaymentPage = () => {
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [billing, setBilling] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);

  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [transactionReference, setTransactionReference] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadPaymentData();
  }, []);

  const loadPaymentData = async () => {
    try {
      setLoading(true);
      setError("");
      setDetailsError("");

      // 1. Get the tenant's assigned property
      const propertyResponse = await api.get("/property/tenant-property");
      const assignedProperty = propertyResponse.data.property;

      if (!assignedProperty?._id) {
        setProperty(null);
        return;
      }

      setProperty(assignedProperty);

      // 2. Get unpaid rent months
      const rentResponse = await api.get(
        `/property/pending-rent?propertyId=${assignedProperty._id}`,
      );

      const unpaidMonths = rentResponse.data.pendingMonths || [];

      if (!rentResponse.data.pending || unpaidMonths.length === 0) {
        setBilling(null);
        return;
      }

      // The server-side rent calculation uses the oldest unpaid month first.
      const oldestUnpaid = unpaidMonths[0];
      setBilling(oldestUnpaid);

      // 3. Check whether this month already has a pending submission
      const historyResponse = await api.get("/payment/history");
      const payments = historyResponse.data.payments || [];

      const existingPending = payments.find(
        (payment) =>
          payment.month === oldestUnpaid.month &&
          payment.year === oldestUnpaid.year &&
          payment.property?._id === assignedProperty._id &&
          payment.status === "pending_verification",
      );

      if (existingPending) {
        setPendingPayment(existingPending);
        return;
      }

      // 4. Get only this property's landlord payment details
      const detailsResponse = await api.get(
        `/payment/tenant-payment-details?propertyId=${assignedProperty._id}`,
      );

      setPaymentDetails(detailsResponse.data);

      if (!detailsResponse.data.paymentDetails?.upiId) {
        setPaymentMethod("bank_transfer");
      }
    } catch (err) {
      console.error("Payment page loading error:", err);

      if (err.response?.status === 404) {
        setDetailsError(
          err.response.data?.message ||
            "Landlord payment details are not available yet.",
        );
      } else {
        setError(
          err.response?.data?.message || "Unable to load payment information.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const formatMonth = (month, year) =>
    new Date(year, month - 1).toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });

  const availableMethods = [
    {
      value: "upi",
      label: "UPI Transfer",
      icon: Smartphone,
      available: Boolean(paymentDetails?.paymentDetails?.upiId),
    },
    {
      value: "bank_transfer",
      label: "Bank Transfer",
      icon: Landmark,
      available: Boolean(
        paymentDetails?.paymentDetails?.accountHolderName &&
        paymentDetails?.paymentDetails?.bankName &&
        paymentDetails?.paymentDetails?.accountNumber &&
        paymentDetails?.paymentDetails?.ifscCode,
      ),
    },
  ].filter((method) => method.available);

  const copyToClipboard = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Unable to copy. Please copy the details manually.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!property?._id || !billing || submitting) return;

    if (!transactionReference.trim()) {
      setError("Please enter your transaction ID or UTR.");
      return;
    }

    if (!paymentMethod) {
      setError("Please select a payment method.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await api.post("/payment/submit", {
        propertyId: property._id,
        paymentMethod,
        transactionReference: transactionReference.trim(),
      });

      setPendingPayment(response.data.payment);
      setSuccess(
        response.data.message ||
          "Payment submitted. Awaiting landlord verification.",
      );
      setTransactionReference("");
    } catch (err) {
      console.error("Payment submission error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to submit payment. Please try again.",
      );

      // Refresh in case another submission was made.
      if (err.response?.status === 409) {
        await loadPaymentData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#F7F8F5]">
        <Loader2 className="animate-spin text-[#244B3C]" size={32} />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#F7F8F5] p-4">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <Building2 size={36} className="mx-auto text-[#527C61]" />
          <h2 className="mt-3 text-xl font-bold text-gray-800">
            No Property Assigned
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            You need an assigned rental property to make a rent payment.
          </p>
        </div>
      </div>
    );
  }

  if (!billing) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#F7F8F5] p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-sm">
          <CheckCircle2 size={42} className="mx-auto text-green-600" />
          <h2 className="mt-3 text-xl font-bold text-gray-800">
            No Pending Rent
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            There are no unpaid rent months for this property.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mt-5 rounded-lg bg-[#244B3C] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const amount = Number(billing.amount ?? property.rent ?? 0);

  return (
    <div className="min-h-screen bg-[#F7F8F5] px-3 py-5 sm:px-5">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => navigate(-1)}
          className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#527C61] hover:text-[#244B3C]"
        >
          <ArrowLeft size={17} />
          Back
        </button>

        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#527C61]">
            Tenant Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#242B26]">
            Rent Payment
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Transfer rent directly to your assigned landlord.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </div>
        )}

        {/* Rent summary */}
        <div className="mb-5 rounded-2xl bg-[#244B3C] p-5 text-white">
          <p className="text-sm text-white/70">Rent for</p>
          <h2 className="mt-1 text-xl font-bold">
            {formatMonth(billing.month, billing.year)}
          </h2>

          <div className="mt-4 flex items-center gap-1">
            <IndianRupee size={25} />
            <span className="text-3xl font-extrabold">
              {amount.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="mt-4 border-t border-white/20 pt-3 text-sm text-white/80">
            {property.title}
          </div>
        </div>

        {/* Pending verification */}
        {pendingPayment ? (
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Clock3 size={30} className="text-amber-600" />
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Awaiting Verification
                </h2>
                <p className="text-sm text-gray-500">
                  Your payment has been submitted to your landlord.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3 rounded-xl bg-amber-50 p-4 text-sm">
              <p>
                <strong>Transaction ID:</strong>{" "}
                {pendingPayment.transactionReference}
              </p>
              <p>
                <strong>Submitted:</strong>{" "}
                {new Date(pendingPayment.createdAt).toLocaleString("en-IN")}
              </p>
              <p>
                <strong>Amount:</strong> ₹
                {Number(pendingPayment.amount).toLocaleString("en-IN")}
              </p>
            </div>

            <p className="mt-4 text-xs leading-5 text-gray-500">
              Your rent will be marked as paid only after your landlord confirms
              that the money has been received.
            </p>
          </div>
        ) : (
          <>
            {detailsError ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {detailsError}
              </div>
            ) : paymentDetails ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Landlord details */}
                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-4 text-lg font-bold text-gray-800">
                    Landlord Payment Details
                  </h2>

                  <p className="mb-4 text-sm text-gray-500">
                    Pay directly to{" "}
                    <strong className="text-gray-800">
                      {paymentDetails.landlord?.name}
                    </strong>
                  </p>

                  {availableMethods.length === 0 ? (
                    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                      The landlord has not configured a complete payment method
                      yet.
                    </p>
                  ) : (
                    <>
                      <div className="mb-4 space-y-3">
                        {availableMethods.map((method) => {
                          const Icon = method.icon;

                          return (
                            <label
                              key={method.value}
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${
                                paymentMethod === method.value
                                  ? "border-[#527C61] bg-[#F1F5EF]"
                                  : "border-gray-200"
                              }`}
                            >
                              <input
                                type="radio"
                                name="paymentMethod"
                                value={method.value}
                                checked={paymentMethod === method.value}
                                onChange={(e) =>
                                  setPaymentMethod(e.target.value)
                                }
                                className="accent-[#244B3C]"
                              />
                              <Icon size={20} className="text-[#244B3C]" />
                              <span className="text-sm font-semibold text-gray-800">
                                {method.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {paymentMethod === "upi" &&
                        paymentDetails.paymentDetails?.upiId && (
                          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <p className="text-xs text-gray-500">UPI ID</p>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <strong className="break-all text-base text-gray-800">
                                {paymentDetails.paymentDetails.upiId}
                              </strong>
                              <button
                                type="button"
                                onClick={() =>
                                  copyToClipboard(
                                    paymentDetails.paymentDetails.upiId,
                                  )
                                }
                                className="shrink-0 rounded-lg border bg-white p-2 text-[#244B3C]"
                                title="Copy UPI ID"
                              >
                                <Copy size={16} />
                              </button>
                            </div>
                          </div>
                        )}

                      {paymentMethod === "bank_transfer" && (
                        <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
                          {[
                            ["Account Holder", "accountHolderName"],
                            ["Bank Name", "bankName"],
                            ["Account Number", "accountNumber"],
                            ["IFSC Code", "ifscCode"],
                          ].map(([label, key]) => (
                            <div
                              key={key}
                              className="flex items-start justify-between gap-3"
                            >
                              <span className="text-gray-500">{label}</span>
                              <div className="flex items-center gap-2 text-right">
                                <strong className="break-all text-gray-800">
                                  {paymentDetails.paymentDetails?.[key]}
                                </strong>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(
                                      paymentDetails.paymentDetails[key],
                                    )
                                  }
                                  className="shrink-0 rounded border bg-white p-1.5 text-[#244B3C]"
                                  title={`Copy ${label}`}
                                >
                                  <Copy size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </section>

                {/* Transaction reference */}
                {availableMethods.length > 0 && (
                  <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-800">
                      Confirm Your Transfer
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      First transfer ₹{amount.toLocaleString("en-IN")} using the
                      payment details above. Then enter your transaction
                      reference below.
                    </p>

                    <label className="mt-5 block text-sm font-semibold text-gray-700">
                      Transaction ID / UTR
                    </label>

                    <input
                      type="text"
                      value={transactionReference}
                      onChange={(e) => setTransactionReference(e.target.value)}
                      maxLength={100}
                      required
                      placeholder="Enter your UPI transaction ID or bank UTR"
                      className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#527C61] focus:ring-2 focus:ring-[#527C61]/20"
                    />

                    <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                      <ShieldCheck size={17} className="mt-0.5 shrink-0" />
                      Your submission is not an automatic payment confirmation.
                      Your landlord will verify the actual bank credit before
                      marking rent as paid.
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || availableMethods.length === 0}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B3C] px-5 py-3 font-bold text-white transition hover:bg-[#193A2E] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit for Verification"
                      )}
                    </button>
                  </section>
                )}
              </form>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
                Payment details could not be loaded. Please refresh and try
                again.
              </div>
            )}
          </>
        )}

        {success && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle2 size={19} />
            {success}
          </div>
        )}

        <p className="mt-5 text-center text-xs text-gray-400">
          Keep your transaction confirmation for your records.
        </p>
      </div>
    </div>
  );
};

export default PaymentPage;

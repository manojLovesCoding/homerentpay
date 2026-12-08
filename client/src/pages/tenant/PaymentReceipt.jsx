import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Receipt,
  Printer,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from "lucide-react";
import api from "../../api/axios.js";

const PaymentReceipt = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const paymentId = searchParams.get("paymentId");

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReceipt = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await api.get("/payment/history");
        const payments = res.data.payments || [];

        // Only landlord-approved payments qualify for a receipt.
        const paidPayments = payments.filter(
          (payment) => payment.status === "paid",
        );

        const selectedPayment = paymentId
          ? paidPayments.find(
              (payment) => String(payment._id) === String(paymentId),
            )
          : paidPayments.sort(
              (a, b) =>
                new Date(b.paidAt || b.createdAt) -
                new Date(a.paidAt || a.createdAt),
            )[0];

        if (!selectedPayment) {
          setReceipt(null);
          setError(
            paymentId
              ? "This payment receipt is unavailable. The payment may not be approved."
              : "No approved payment receipts are available yet.",
          );
          return;
        }

        setReceipt(selectedPayment);
      } catch (err) {
        console.error("Failed to fetch payment receipt:", err);
        setError(
          err.response?.data?.message ||
            "Unable to load your payment receipt. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchReceipt();
  }, [paymentId]);

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (date) => {
    if (!date || Number.isNaN(new Date(date).getTime())) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getRentMonth = (payment) => {
    if (!payment.month || !payment.year) {
      return "N/A";
    }

    return new Date(
      Number(payment.year),
      Number(payment.month) - 1,
    ).toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-[#244B3C]">
          <Loader2 size={30} className="animate-spin" />
          <p className="text-sm font-medium">Loading your receipt...</p>
        </div>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#E6E3D9] rounded-xl p-6 text-center shadow-sm">
          <AlertCircle size={38} className="mx-auto text-[#B54747]" />

          <h2 className="text-lg font-bold text-[#303B32] mt-3">
            Receipt unavailable
          </h2>

          <p className="text-sm text-[#68756A] mt-2">{error}</p>

          <button
            onClick={() => navigate("/tenant/payments")}
            className="mt-5 inline-flex items-center justify-center gap-2 bg-[#244B3C] hover:bg-[#19382D] text-white rounded-lg px-5 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft size={15} />
            Back to Payments
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5] px-4 py-8 print:bg-white print:p-0">
      <div className="max-w-xl mx-auto">
        {/* ACTIONS */}
        <div className="flex items-center justify-between gap-3 mb-4 print:hidden">
          <button
            onClick={() => navigate("/tenant/payments")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#526056] hover:text-[#244B3C]"
          >
            <ArrowLeft size={16} />
            Back to Payments
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 bg-[#244B3C] hover:bg-[#19382D] text-white rounded-lg px-4 py-2.5 text-sm font-semibold"
          >
            <Printer size={16} />
            Print / Save PDF
          </button>
        </div>

        {/* RECEIPT */}
        <div className="bg-white rounded-xl border border-[#E6E3D9] shadow-sm overflow-hidden print:shadow-none print:border print:border-gray-300">
          {/* HEADER */}
          <div className="bg-[#244B3C] text-white text-center px-6 py-7 print:bg-white print:text-black">
            <div className="w-12 h-12 mx-auto rounded-full bg-white/10 flex items-center justify-center print:bg-gray-100">
              <Receipt size={25} className="text-white print:text-black" />
            </div>

            <h1 className="text-2xl font-bold mt-3">Payment Receipt</h1>

            <p className="text-xs text-[#D6E2D7] mt-1 print:text-gray-600">
              Rental Payment Confirmation
            </p>
          </div>

          <div className="p-5 sm:p-7 space-y-5">
            {/* APPROVAL STATUS */}
            <div className="bg-[#EAF2E9] border border-[#D5E5D4] rounded-xl p-4 flex items-center gap-3 print:bg-white">
              <CheckCircle2 size={25} className="text-[#3F7050] shrink-0" />

              <div>
                <p className="text-sm font-bold text-[#3F7050]">
                  Payment Approved
                </p>
                <p className="text-xs text-[#68756A] mt-0.5">
                  This payment has been verified by the landlord.
                </p>
              </div>
            </div>

            {/* AMOUNT */}
            <div className="text-center py-3">
              <p className="text-xs text-[#8A958B] uppercase tracking-wider">
                Amount Paid
              </p>

              <p className="text-3xl font-bold text-[#244B3C] mt-2">
                ₹{formatAmount(receipt.amount)}
              </p>

              <p className="text-xs text-[#8A958B] mt-1">INR · Indian Rupees</p>
            </div>

            <div className="border-t border-dashed border-[#DADDD5]" />

            {/* TENANT DETAILS */}
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68756A] mb-3">
                Tenant Details
              </h2>

              <div className="space-y-3">
                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Tenant Name</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right">
                    {receipt.tenant?.name || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Email</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right break-all">
                    {receipt.tenant?.email || "N/A"}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-[#EEEDE7]" />

            {/* PROPERTY DETAILS */}
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68756A] mb-3">
                Rental Details
              </h2>

              <div className="space-y-3">
                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Property</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right">
                    {receipt.property?.title || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Landlord</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right">
                    {receipt.landlord?.name || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Rent For</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right">
                    {getRentMonth(receipt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-[#EEEDE7]" />

            {/* TRANSACTION DETAILS */}
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68756A] mb-3">
                Transaction Details
              </h2>

              <div className="space-y-3">
                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Payment ID</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right break-all">
                    {receipt._id || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Payment Method</span>
                  <span className="text-sm font-semibold text-[#303B32] capitalize text-right">
                    {receipt.paymentMethod?.replace("_", " ") || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">
                    Transaction Reference
                  </span>
                  <span className="text-sm font-semibold text-[#303B32] text-right break-all">
                    {receipt.transactionReference || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Approved On</span>
                  <span className="text-sm font-semibold text-[#303B32] text-right">
                    {formatDate(receipt.paidAt)}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-sm text-[#68756A]">Status</span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3F7050]">
                    <CheckCircle2 size={15} />
                    Paid
                  </span>
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="border-t border-dashed border-[#DADDD5] pt-5 text-center">
              <p className="text-sm font-semibold text-[#244B3C]">
                Thank you for your payment.
              </p>

              <p className="text-xs text-[#8A958B] mt-1">
                This receipt confirms landlord approval of the payment.
              </p>

              <p className="text-[10px] text-[#A0A89F] mt-4">
                Generated electronically · No physical signature required
              </p>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-[#8A958B] text-center mt-4 print:hidden">
          Use Print / Save PDF to keep a copy of this receipt.
        </p>
      </div>
    </div>
  );
};

export default PaymentReceipt;

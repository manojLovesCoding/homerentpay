
import React, { useEffect, useState } from "react";
import {
  CreditCard,
  Receipt,
  CheckCircle2,
  CalendarDays,
  Clock3,
  AlertCircle,
  XCircle,
  RefreshCw,
  Eye,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios.js";

const PaymentHistory = () => {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    getHistory();
  }, []);

  const getHistory = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);

      const { data } = await api.get("/payment/history");
      setPayments(data.payments || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load payment history"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const isPaid = (status) =>
    ["paid", "success", "completed"].includes(
      String(status || "").toLowerCase()
    );

  // Open the receipt for the selected approved payment.
  const handleViewReceipt = (payment) => {
    if (!payment?._id || !isPaid(payment.status)) {
      toast.error("Receipt is available only for approved payments");
      return;
    }

    navigate(`/tenant/receipt?paymentId=${payment._id}`);
  };

  const getStatusLabel = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "paid":
      case "success":
      case "completed":
        return "Paid";
      case "pending_verification":
        return "Awaiting Verification";
      case "rejected":
        return "Rejected";
      case "failed":
        return "Failed";
      case "created":
        return "Created";
      default:
        return status || "Unknown";
    }
  };

  const getStatusStyle = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "paid":
      case "success":
      case "completed":
        return "bg-[#EAF1E9] text-[#244B3C]";
      case "pending_verification":
        return "bg-[#FFF4DF] text-[#98712F]";
      case "rejected":
        return "bg-red-50 text-red-600";
      case "failed":
        return "bg-gray-100 text-gray-600";
      default:
        return "bg-[#F3F3EF] text-[#68756A]";
    }
  };

  const getStatusIcon = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "paid":
      case "success":
      case "completed":
        return <CheckCircle2 size={13} />;
      case "pending_verification":
        return <Clock3 size={13} />;
      case "rejected":
        return <XCircle size={13} />;
      default:
        return <AlertCircle size={13} />;
    }
  };

  const paidPayments = payments.filter((payment) =>
    isPaid(payment.status)
  );

  const totalPaid = paidPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );

  const pendingCount = payments.filter(
    (payment) => payment.status === "pending_verification"
  ).length;

  const rejectedCount = payments.filter(
    (payment) => payment.status === "rejected"
  ).length;

  const formatMonth = (payment) => {
    if (payment.month && payment.year) {
      return new Date(
        Number(payment.year),
        Number(payment.month) - 1
      ).toLocaleString("en-IN", {
        month: "long",
        year: "numeric",
      });
    }

    if (!payment.createdAt) return "—";

    return new Date(payment.createdAt).toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });
  };

  const formatDate = (payment) => {
    const raw = isPaid(payment.status)
      ? payment.paidAt || payment.createdAt
      : payment.createdAt;

    if (!raw) return "—";

    const date = new Date(raw);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN");

  const getPaymentMethod = (method) => {
    if (method === "bank_transfer") return "Bank Transfer";
    if (method === "upi") return "UPI";
    return method || "—";
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F7F8F5]">
        <div className="flex flex-col items-center">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#A8BDA5] border-t-[#244B3C]" />
          <p className="mt-3 text-sm font-medium text-[#68756A]">
            Loading payment history...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F7F8F5] px-3 py-4 sm:px-5 lg:px-6">
      <div className="mx-auto max-w-6xl space-y-4">

        {/* Header */}
        <div className="rounded-2xl bg-[#244B3C] px-5 py-5 shadow-sm sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                <CreditCard size={23} />
              </div>

              <div>
                <h1 className="text-xl font-bold text-white sm:text-2xl">
                  Payment History
                </h1>
                <p className="mt-1 text-xs text-[#DCE8DC] sm:text-sm">
                  Track your rental payments and verification status.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 sm:min-w-[175px]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DCE8DC]">
                  Total Paid
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  ₹{formatAmount(totalPaid)}
                </p>
              </div>

              <CheckCircle2 size={22} className="text-[#DCE8DC]" />
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex items-center justify-between rounded-xl border border-[#E6E3D9] bg-white p-4 shadow-sm">
            <div>
              <p className="text-xs font-medium text-[#68756A]">
                Total Payments
              </p>
              <p className="mt-1 text-2xl font-bold text-[#242B26]">
                {payments.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F4EA] text-[#527C61]">
              <Receipt size={20} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E6E3D9] bg-white p-4 shadow-sm">
            <div>
              <p className="text-xs font-medium text-[#68756A]">
                Approved
              </p>
              <p className="mt-1 text-2xl font-bold text-[#244B3C]">
                {paidPayments.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF1E9] text-[#527C61]">
              <CheckCircle2 size={21} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E6E3D9] bg-white p-4 shadow-sm">
            <div>
              <p className="text-xs font-medium text-[#68756A]">
                Awaiting
              </p>
              <p className="mt-1 text-2xl font-bold text-[#A47735]">
                {pendingCount}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4DF] text-[#A47735]">
              <Clock3 size={21} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E6E3D9] bg-white p-4 shadow-sm">
            <div>
              <p className="text-xs font-medium text-[#68756A]">
                Rejected
              </p>
              <p className="mt-1 text-2xl font-bold text-red-600">
                {rejectedCount}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <XCircle size={21} />
            </div>
          </div>
        </div>

        {/* Transaction History */}
        <div className="overflow-hidden rounded-2xl border border-[#E6E3D9] bg-white shadow-sm">

          {/* Section Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E6E3D9] px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-base font-bold text-[#242B26]">
                Transaction History
              </h2>
              <p className="mt-0.5 text-xs text-[#68756A]">
                Your rental payment records and approval status
              </p>
            </div>

            <button
              type="button"
              onClick={() => getHistory(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3D9] px-3 py-2 text-xs font-semibold text-[#244B3C] hover:bg-[#F7F8F5] disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {payments.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7F4EA] text-[#527C61]">
                <CreditCard size={27} />
              </div>

              <h3 className="mt-3 text-base font-semibold text-[#242B26]">
                No payments yet
              </h3>

              <p className="mx-auto mt-1 max-w-sm text-xs text-[#68756A]">
                Your rental payment transactions will appear here after you
                submit your first payment.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#F7F8F5]">
                      {[
                        "Rent For",
                        "Amount",
                        "Payment Method",
                        "Reference",
                        "Date",
                        "Status",
                        "Receipt",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-[#68756A]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F0EFE9]">
                    {payments.map((payment) => (
                      <React.Fragment key={payment._id}>
                        <tr className="transition-colors hover:bg-[#FAFBF8]">
                          <td className="px-5 py-3">
                            <p className="text-sm font-semibold text-[#242B26]">
                              {formatMonth(payment)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#879087]">
                              Monthly rent
                            </p>
                          </td>

                          <td className="px-5 py-3">
                            <span className="text-sm font-bold text-[#244B3C]">
                              ₹{formatAmount(payment.amount)}
                            </span>
                          </td>

                          <td className="px-5 py-3 text-xs text-[#526056]">
                            {getPaymentMethod(payment.paymentMethod)}
                          </td>

                          <td className="max-w-[180px] px-5 py-3">
                            <span className="break-all text-xs text-[#526056]">
                              {payment.transactionReference || "—"}
                            </span>
                          </td>

                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2 text-xs text-[#526056]">
                              <CalendarDays
                                size={14}
                                className="shrink-0 text-[#A8BDA5]"
                              />
                              {formatDate(payment)}
                            </div>
                          </td>

                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${getStatusStyle(payment.status)}`}
                            >
                              {getStatusIcon(payment.status)}
                              {getStatusLabel(payment.status)}
                            </span>
                          </td>

                          <td className="px-5 py-3">
                            {isPaid(payment.status) ? (
                              <button
                                type="button"
                                onClick={() => handleViewReceipt(payment)}
                                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#244B3C] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#19382C]"
                              >
                                <Eye size={14} />
                                View Receipt
                              </button>
                            ) : (
                              <span className="text-xs text-[#A0A79F]">
                                Not available
                              </span>
                            )}
                          </td>
                        </tr>

                        {payment.status === "rejected" &&
                          payment.rejectionReason && (
                            <tr className="bg-red-50/60">
                              <td colSpan="7" className="px-5 py-3">
                                <div className="flex items-start gap-2 text-xs text-red-700">
                                  <AlertCircle
                                    size={15}
                                    className="mt-0.5 shrink-0"
                                  />
                                  <div>
                                    <p className="font-bold">
                                      Landlord's rejection reason
                                    </p>
                                    <p className="mt-1">
                                      {payment.rejectionReason}
                                    </p>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="divide-y divide-[#F0EFE9] md:hidden">
                {payments.map((payment) => (
                  <div key={payment._id} className="px-4 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#242B26]">
                          {formatMonth(payment)}
                        </p>

                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#879087]">
                          <CalendarDays size={12} />
                          {isPaid(payment.status) ? "Paid on " : "Submitted on "}
                          {formatDate(payment)}
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${getStatusStyle(payment.status)}`}
                      >
                        {getStatusIcon(payment.status)}
                        {getStatusLabel(payment.status)}
                      </span>
                    </div>

                    <div className="mt-3 rounded-lg bg-[#F7F8F5] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#68756A]">
                          Amount
                        </span>
                        <span className="text-base font-bold text-[#244B3C]">
                          ₹{formatAmount(payment.amount)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E6E3D9] pt-3">
                        <span className="text-xs text-[#68756A]">
                          Payment Method
                        </span>
                        <span className="text-xs font-semibold text-[#526056]">
                          {getPaymentMethod(payment.paymentMethod)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-col gap-1 border-t border-[#E6E3D9] pt-3">
                        <span className="text-[10px] font-semibold text-[#89938A]">
                          TRANSACTION REFERENCE / UTR
                        </span>
                        <span className="break-all text-xs font-medium text-[#526056]">
                          {payment.transactionReference || "—"}
                        </span>
                      </div>
                    </div>

                    {isPaid(payment.status) && (
                      <button
                        type="button"
                        onClick={() => handleViewReceipt(payment)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#244B3C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#19382C]"
                      >
                        <Eye size={15} />
                        View Payment Receipt
                      </button>
                    )}

                    {payment.status === "pending_verification" && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#FFF4DF] p-3 text-[11px] leading-5 text-[#8A682F]">
                        <Clock3 size={14} className="mt-0.5 shrink-0" />
                        Your payment has been submitted. The landlord will
                        verify the transaction.
                      </div>
                    )}

                    {payment.status === "rejected" && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-[11px] leading-5 text-red-700">
                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold">Payment rejected</p>
                          <p className="mt-1">
                            {payment.rejectionReason ||
                              "Please contact your landlord for more details."}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Footer */}
          {payments.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-[#E6E3D9] bg-[#F7F8F5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-[#68756A]">
                Showing{" "}
                <span className="font-semibold text-[#242B26]">
                  {payments.length}
                </span>{" "}
                transaction{payments.length !== 1 ? "s" : ""}
              </p>

              <p className="text-xs text-[#68756A]">
                Total approved:{" "}
                <span className="font-bold text-[#244B3C]">
                  ₹{formatAmount(totalPaid)}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Information Note */}
        <div className="flex items-start gap-2 rounded-xl border border-[#E6E3D9] bg-white px-4 py-3 text-[11px] leading-5 text-[#68756A]">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#527C61]" />
          A payment is counted as paid only after your landlord verifies that
          the money has been credited to their account.
        </div>
      </div>
    </div>
  );
};

export default PaymentHistory;

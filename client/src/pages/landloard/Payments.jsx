
import React, { useEffect, useState } from "react";
import {
  Wallet,
  Clock3,
  Receipt,
  TrendingUp,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  BadgeCheck,
  XCircle,
  RefreshCw,
  AlertCircle,
  Building2,
  User,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [rejectingPayment, setRejectingPayment] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);

      const [summaryRes, pendingRes] = await Promise.all([
        api.get("/payment/landlord-summary"),
        api.get("/payment/pending-verification"),
      ]);

      setPayments(summaryRes.data.payments || []);
      setPendingVerifications(pendingRes.data.payments || []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load payment information"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleApprove = async (payment) => {
    const confirmed = window.confirm(
      `Have you confirmed that ₹${formatAmount(payment.amount)} was received in your bank account or UPI?\n\nOnly approve if the money is actually credited.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(payment._id);

      await api.patch(`/payment/verify/${payment._id}`);

      toast.success("Payment approved successfully");
      await fetchPayments();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to approve payment"
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleReject = async () => {
    if (!rejectingPayment) return;

    const reason = rejectionReason.trim();

    if (!reason) {
      toast.error("Please enter a rejection reason");
      return;
    }

    try {
      setActionLoading(rejectingPayment._id);

      await api.patch(`/payment/reject/${rejectingPayment._id}`, {
        reason,
      });

      toast.success("Payment submission rejected");
      setRejectingPayment(null);
      setRejectionReason("");
      await fetchPayments();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to reject payment"
      );
    } finally {
      setActionLoading("");
    }
  };

  const formatMonth = (year, month) => {
    if (!year || !month) return "—";

    return new Date(year, month - 1).toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });
  };

  const formatDateTime = (raw) => {
    if (!raw) return null;

    const date = new Date(raw);

    if (Number.isNaN(date.getTime())) return null;

    return {
      date: date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      time: date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  const getPaidDateTime = (payment) => {
    const raw =
      payment.paidAt ||
      (payment.status === "paid" ? payment.createdAt : null);

    return formatDateTime(raw);
  };

  const formatAmount = (amount) =>
    new Intl.NumberFormat("en-IN").format(Number(amount || 0));

  const getInitial = (name) => name?.trim()?.charAt(0)?.toUpperCase() || "T";

  const totalCollected = payments
    .filter((payment) => payment.status === "paid")
    .reduce((total, payment) => total + Number(payment.amount || 0), 0);

  const totalPending = pendingVerifications.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );

  const paidCount = payments.filter(
    (payment) => payment.status === "paid"
  ).length;

  const pendingCount = pendingVerifications.length;

  const totalRecorded = payments.length + pendingVerifications.length;

  const collectionRate = totalRecorded
    ? Math.round((paidCount / totalRecorded) * 100)
    : 0;

  const stats = [
    {
      title: "Total Collected",
      value: `₹${formatAmount(totalCollected)}`,
      subtitle: `${paidCount} approved payments`,
      icon: Wallet,
      iconBg: "bg-[#EAF1E9]",
      iconColor: "text-[#527C61]",
      accent: "border-[#A8BDA5]",
    },
    {
      title: "Awaiting Verification",
      value: `₹${formatAmount(totalPending)}`,
      subtitle: `${pendingCount} submissions awaiting review`,
      icon: Clock3,
      iconBg: "bg-[#F7F0E2]",
      iconColor: "text-[#B1843F]",
      accent: "border-[#D6A45D]",
    },
    {
      title: "Total Transactions",
      value: totalRecorded,
      subtitle: "Approved and pending submissions",
      icon: Receipt,
      iconBg: "bg-[#EDF1EB]",
      iconColor: "text-[#527C61]",
      accent: "border-[#A8BDA5]",
    },
    {
      title: "Collection Rate",
      value: `${collectionRate}%`,
      subtitle: "Approved out of recorded payments",
      icon: TrendingUp,
      iconBg: "bg-[#F7F4EA]",
      iconColor: "text-[#B1843F]",
      accent: "border-[#D6A45D]",
    },
  ];

  const getStatusStyle = (status) => {
    switch (status) {
      case "paid":
        return "bg-[#EAF1E9] text-[#527C61]";
      case "pending_verification":
        return "bg-[#FFF4DF] text-[#A47735]";
      case "rejected":
        return "bg-red-50 text-red-600";
      case "failed":
        return "bg-gray-100 text-gray-600";
      default:
        return "bg-[#F7F0E2] text-[#A47735]";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "paid":
        return "Paid";
      case "pending_verification":
        return "Awaiting Verification";
      case "rejected":
        return "Rejected";
      case "failed":
        return "Failed";
      default:
        return "Pending";
    }
  };

  if (loading) {
    return (
      <div className="bg-[#F7F8F5] p-3 sm:p-4">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="mb-5">
            <div className="h-3 w-28 rounded bg-[#E6E3D9]" />
            <div className="mt-3 h-7 w-44 rounded bg-[#E6E3D9]" />
            <div className="mt-2 h-3 w-64 max-w-full rounded bg-[#E6E3D9]" />
          </div>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-28 rounded-xl border border-[#E6E3D9] bg-white"
              />
            ))}
          </div>

          <div className="mt-4 h-72 rounded-2xl border border-[#E6E3D9] bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5] p-3 sm:p-4">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#A8BDA5]/50 bg-[#EAF1E9] px-2.5 py-1 text-[10px] font-bold text-[#244B3C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#527C61]" />
              FINANCIAL OVERVIEW
            </div>

            <h1 className="text-xl font-bold tracking-tight text-[#242B26] sm:text-2xl">
              Payments
            </h1>

            <p className="mt-0.5 text-xs text-[#68756A] sm:text-sm">
              Review tenant submissions and track your rental income.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchPayments(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E6E3D9] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#244B3C] shadow-sm transition hover:bg-[#F7F8F5] disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className={`relative overflow-hidden rounded-xl border border-[#E6E3D9] border-l-[3px] ${stat.accent} bg-white p-3.5 shadow-sm transition hover:shadow-md sm:p-4`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.iconBg} ${stat.iconColor}`}
                  >
                    <Icon size={18} />
                  </div>

                  <span className="text-[10px] font-semibold text-[#A0A99F]">
                    {stat.title === "Total Collected"
                      ? "PAID"
                      : stat.title === "Awaiting Verification"
                        ? "REVIEW"
                        : stat.title === "Collection Rate"
                          ? "RATE"
                          : "ALL"}
                  </span>
                </div>

                <p className="mt-3 text-[11px] font-medium text-[#68756A]">
                  {stat.title}
                </p>

                <h2 className="mt-0.5 truncate text-lg font-bold tracking-tight text-[#242B26] sm:text-xl">
                  {stat.value}
                </h2>

                <p className="mt-1 text-[10px] text-[#68756A]">
                  {stat.subtitle}
                </p>
              </div>
            );
          })}
        </div>

        {/* Pending Verification */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[#E6D9BC] bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-[#E6D9BC] bg-[#FFFCF5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Clock3 size={17} className="text-[#A47735]" />
                <h2 className="text-sm font-bold text-[#242B26]">
                  Pending Verification
                </h2>
                {pendingCount > 0 && (
                  <span className="rounded-full bg-[#F7F0E2] px-2 py-0.5 text-[10px] font-bold text-[#A47735]">
                    {pendingCount}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[10px] text-[#68756A]">
                Confirm the money has reached your account before approving.
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#FFF4DF] px-2.5 py-1.5 text-[10px] font-bold text-[#A47735]">
              <AlertCircle size={12} />
              Action Required
            </span>
          </div>

          {pendingVerifications.length > 0 ? (
            <div className="divide-y divide-[#F0EFE9]">
              {pendingVerifications.map((payment) => {
                const tenantName = payment.tenant?.name || "Unknown Tenant";
                const isBusy = actionLoading === payment._id;

                return (
                  <div key={payment._id} className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF1E9] text-sm font-bold text-[#244B3C]">
                            {getInitial(tenantName)}
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#242B26]">
                              {tenantName}
                            </p>
                            <p className="text-[10px] text-[#89938A]">
                              {payment.tenant?.email || "Tenant"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                              Amount
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-sm font-bold text-[#242B26]">
                              <IndianRupee size={14} />
                              {formatAmount(payment.amount)}
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                              Billing Month
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#526056]">
                              <CalendarDays size={13} />
                              {formatMonth(payment.year, payment.month)}
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                              Payment Method
                            </p>
                            <p className="mt-1 text-xs font-semibold capitalize text-[#526056]">
                              {payment.paymentMethod === "bank_transfer"
                                ? "Bank Transfer"
                                : payment.paymentMethod || "—"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 rounded-lg border border-[#E6E3D9] bg-[#F7F8F5] p-3">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                            Transaction Reference / UTR
                          </p>
                          <p className="mt-1 break-all text-xs font-bold text-[#244B3C]">
                            {payment.transactionReference || "Not provided"}
                          </p>

                          {payment.createdAt && (
                            <p className="mt-2 text-[10px] text-[#89938A]">
                              Submitted: {formatDateTime(payment.createdAt)?.date || "—"}
                              {" "}
                              {formatDateTime(payment.createdAt)?.time || ""}
                            </p>
                          )}

                          {payment.property?.title && (
                            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#68756A]">
                              <Building2 size={12} />
                              {payment.property.title}
                            </p>
                          )}
                        </div>

                        {payment.proofUrl && (
                          <a
                            href={payment.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#527C61] underline"
                          >
                            <Receipt size={13} />
                            View payment proof
                          </a>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-row gap-2 lg:w-40 lg:flex-col">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApprove(payment)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#527C61] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#3E644C] disabled:cursor-not-allowed disabled:opacity-60 lg:flex-none"
                        >
                          <BadgeCheck size={15} />
                          {isBusy ? "Please wait..." : "Approve"}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingPayment(payment);
                            setRejectionReason("");
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60 lg:flex-none"
                        >
                          <XCircle size={15} />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF1E9] text-[#527C61]">
                <CheckCircle2 size={22} />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#242B26]">
                No pending submissions
              </h3>
              <p className="mt-1 text-xs text-[#89938A]">
                New tenant payment submissions will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Rejection Modal */}
        {rejectingPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
              <div className="flex items-center gap-2">
                <XCircle size={20} className="text-red-600" />
                <h3 className="text-base font-bold text-[#242B26]">
                  Reject Payment Submission
                </h3>
              </div>

              <p className="mt-2 text-xs leading-5 text-[#68756A]">
                Enter a clear reason so the tenant understands why this
                payment submission was rejected.
              </p>

              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                maxLength={500}
                placeholder="Example: Transaction not credited to the bank account."
                className="mt-4 w-full rounded-lg border border-[#E6E3D9] p-3 text-sm text-[#242B26] outline-none focus:border-[#527C61]"
              />

              <p className="mt-1 text-right text-[10px] text-[#89938A]">
                {rejectionReason.length}/500
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  disabled={actionLoading === rejectingPayment._id}
                  onClick={() => {
                    setRejectingPayment(null);
                    setRejectionReason("");
                  }}
                  className="flex-1 rounded-lg border border-[#E6E3D9] px-3 py-2.5 text-xs font-bold text-[#526056] hover:bg-[#F7F8F5]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={actionLoading === rejectingPayment._id}
                  onClick={handleReject}
                  className="flex-1 rounded-lg bg-red-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {actionLoading === rejectingPayment._id
                    ? "Please wait..."
                    : "Confirm Rejection"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment History */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[#E6E3D9] bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[#E6E3D9] px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-[#242B26]">
                Payment History
              </h2>
              <p className="mt-0.5 text-[10px] text-[#68756A]">
                Approved rental payment records
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF1E9] px-2.5 py-1.5 text-[10px] font-bold text-[#527C61]">
              <CheckCircle2 size={12} />
              {paidCount} Paid
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E6E3D9] bg-[#F7F8F5]">
                  {[
                    "Tenant",
                    "Billing Month",
                    "Amount",
                    "Paid On",
                    "Status",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-[#68756A]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {payments.length > 0 ? (
                  payments.map((payment) => {
                    const tenantName = payment.tenant?.name || "Unknown Tenant";
                    const paidAt = getPaidDateTime(payment);

                    return (
                      <tr
                        key={payment._id}
                        className="border-b border-[#F0EFE9] transition last:border-0 hover:bg-[#F7F8F5]"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF1E9] text-sm font-bold text-[#244B3C]">
                              {getInitial(tenantName)}
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#242B26]">
                                {tenantName}
                              </p>
                              {payment.tenant?.email && (
                                <p className="mt-0.5 text-[10px] text-[#89938A]">
                                  {payment.tenant.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 text-xs font-medium text-[#526056]">
                            <CalendarDays size={15} className="text-[#A8BDA5]" />
                            {formatMonth(payment.year, payment.month)}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span className="text-xs font-bold text-[#242B26]">
                            ₹{formatAmount(payment.amount)}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          {paidAt ? (
                            <>
                              <p className="text-xs font-medium text-[#3C493F]">
                                {paidAt.date}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#89938A]">
                                <Clock3 size={11} />
                                {paidAt.time}
                              </p>
                            </>
                          ) : (
                            <span className="text-xs text-[#89938A]">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(payment.status)}`}
                          >
                            {getStatusLabel(payment.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="px-4 py-12 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F4EA] text-[#527C61]">
                        <CreditCard size={22} />
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-[#242B26]">
                        No payment history yet
                      </h3>
                      <p className="mt-1 text-xs text-[#89938A]">
                        Approved payment records will appear here.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-[#F0EFE9] md:hidden">
            {payments.length > 0 ? (
              payments.map((payment) => {
                const tenantName = payment.tenant?.name || "Unknown Tenant";
                const paidAt = getPaidDateTime(payment);

                return (
                  <div key={payment._id} className="p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF1E9] text-sm font-bold text-[#244B3C]">
                          {getInitial(tenantName)}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#242B26]">
                            {tenantName}
                          </p>
                          {payment.tenant?.email && (
                            <p className="truncate text-[10px] text-[#89938A]">
                              {payment.tenant.email}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(payment.status)}`}
                      >
                        {getStatusLabel(payment.status)}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-[#F7F8F5] p-3">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                          Billing Month
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
                          <CalendarDays size={13} className="text-[#527C61]" />
                          {formatMonth(payment.year, payment.month)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                          Amount
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#242B26]">
                          <IndianRupee size={13} />
                          {formatAmount(payment.amount)}
                        </p>
                      </div>

                      <div className="col-span-2 border-t border-[#E6E3D9] pt-3">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#89938A]">
                          Paid On
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
                          <Clock3 size={13} className="text-[#527C61]" />
                          {paidAt ? `${paidAt.date}, ${paidAt.time}` : "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="px-4 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F4EA] text-[#527C61]">
                  <CreditCard size={22} />
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#242B26]">
                  No payment history yet
                </h3>
                <p className="mt-1 text-xs text-[#89938A]">
                  Approved payment records will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payments;

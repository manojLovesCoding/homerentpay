
import React, { useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  Search,
  CreditCard,
  CheckCircle2,
  Clock3,
  XCircle,
  AlertCircle,
  Wallet,
} from "lucide-react";
import api from "../../api/axios.js";

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchPayments = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const res = await api.get("/payment/all");
      setPayments(res.data.payments || []);
    } catch (err) {
      console.error("Failed to fetch payments:", err);
      setError(
        err.response?.data?.message || "Unable to load payment records."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  const getRentMonth = (payment) => {
    const date =
      payment.month && payment.year
        ? new Date(Number(payment.year), Number(payment.month) - 1)
        : new Date(payment.createdAt);

    return date.toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });
  };

  const getPaymentDate = (payment) =>
    new Date(
      payment.status === "paid" && payment.paidAt
        ? payment.paidAt
        : payment.createdAt
    );

  const getStatusDetails = (status) => {
    switch (status) {
      case "paid":
        return {
          label: "Paid",
          className: "bg-[#EAF2E9] text-[#3F7050]",
          icon: CheckCircle2,
        };

      case "pending_verification":
        return {
          label: "Awaiting Verification",
          className: "bg-[#FFF4DF] text-[#A47735]",
          icon: Clock3,
        };

      case "rejected":
        return {
          label: "Rejected",
          className: "bg-[#FCEAEA] text-[#B54747]",
          icon: XCircle,
        };

      case "failed":
        return {
          label: "Failed",
          className: "bg-[#FCEAEA] text-[#B54747]",
          icon: AlertCircle,
        };

      case "created":
        return {
          label: "Created",
          className: "bg-[#EDF0F3] text-[#64748B]",
          icon: Clock3,
        };

      default:
        return {
          label: status || "Unknown",
          className: "bg-gray-100 text-gray-600",
          icon: AlertCircle,
        };
    }
  };

  const summary = useMemo(() => {
    const paid = payments.filter((p) => p.status === "paid");
    const awaiting = payments.filter(
      (p) => p.status === "pending_verification"
    );
    const rejected = payments.filter((p) => p.status === "rejected");
    const failed = payments.filter((p) => p.status === "failed");
    const created = payments.filter((p) => p.status === "created");

    const revenue = paid.reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0
    );

    const awaitingAmount = awaiting.reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0
    );

    return {
      total: payments.length,
      paid: paid.length,
      awaiting: awaiting.length,
      rejected: rejected.length,
      failed: failed.length,
      created: created.length,
      revenue,
      awaitingAmount,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesStatus =
        statusFilter === "all" || payment.status === statusFilter;

      const searchableText = [
        payment.tenant?.name,
        payment.tenant?.email,
        payment.landlord?.name,
        payment.property?.title,
        payment.property?.city,
        payment.transactionReference,
        payment.paymentMethod,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!term || searchableText.includes(term));
    });
  }, [payments, search, statusFilter]);

  const Avatar = ({ name, landlord = false }) => (
    <div
      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
        landlord
          ? "bg-[#F5EDDF] text-[#A47735]"
          : "bg-[#E8EEE8] text-[#244B3C]"
      }`}
    >
      {name?.charAt(0)?.toUpperCase() || (landlord ? "L" : "T")}
    </div>
  );

  const StatusBadge = ({ status }) => {
    const details = getStatusDetails(status);
    const Icon = details.icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ${details.className}`}
      >
        <Icon size={12} />
        {details.label}
      </span>
    );
  };

  const formatDate = (date) => {
    if (!date || Number.isNaN(new Date(date).getTime())) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date || Number.isNaN(new Date(date).getTime())) return "";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="bg-[#F7F8F5] min-h-screen p-4 lg:p-5">
        <div className="max-w-7xl mx-auto space-y-4 animate-pulse">
          <div className="h-28 bg-[#244B3C] rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-24 bg-white rounded-xl border border-[#E6E3D9]"
              />
            ))}
          </div>
          <div className="h-64 bg-white rounded-xl border border-[#E6E3D9]" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F8F5] min-h-screen p-3 sm:p-4 lg:p-5">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* HEADER */}
        <div className="bg-[#244B3C] rounded-xl px-4 py-4 sm:px-5 sm:py-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[#C6D8C8] text-xs mb-1">
                <CreditCard size={14} />
                <span>Financial Management</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-white">
                Payments
              </h1>

              <p className="text-xs sm:text-sm text-[#D6E2D7] mt-1">
                Monitor rent collections and payment verification statuses.
              </p>
            </div>

            <button
              onClick={() => fetchPayments(true)}
              disabled={refreshing}
              className="shrink-0 flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between gap-3">
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={() => fetchPayments(true)}
              className="text-xs font-semibold text-red-700 underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-[#E6E3D9] rounded-xl p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#68756A]">Total Transactions</p>
              <CreditCard size={17} className="text-[#68756A]" />
            </div>
            <p className="text-xl font-bold text-[#244B3C] mt-2">
              {summary.total}
            </p>
          </div>

          <div className="bg-white border border-[#E6E3D9] rounded-xl p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#68756A]">Approved Payments</p>
              <CheckCircle2 size={17} className="text-[#527C61]" />
            </div>
            <p className="text-xl font-bold text-[#527C61] mt-2">
              {summary.paid}
            </p>
          </div>

          <div className="bg-white border border-[#E6E3D9] rounded-xl p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#68756A]">Awaiting Verification</p>
              <Clock3 size={17} className="text-[#B18442]" />
            </div>
            <p className="text-xl font-bold text-[#B18442] mt-2">
              {summary.awaiting}
            </p>
            <p className="text-[10px] text-[#8A958B] mt-1">
              ₹{formatAmount(summary.awaitingAmount)}
            </p>
          </div>

          <div className="bg-white border border-[#E6E3D9] rounded-xl p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#68756A]">Approved Revenue</p>
              <Wallet size={17} className="text-[#244B3C]" />
            </div>
            <p className="text-xl font-bold text-[#244B3C] mt-2 truncate">
              ₹{formatAmount(summary.revenue)}
            </p>
            <p className="text-[10px] text-[#8A958B] mt-1">
              Approved payments only
            </p>
          </div>
        </div>

        {/* ADDITIONAL STATUS COUNTS */}
        <div className="flex flex-wrap gap-2">
          <span className="bg-[#FCEAEA] text-[#B54747] rounded-full px-3 py-1.5 text-[10px] font-semibold">
            Rejected: {summary.rejected}
          </span>
          <span className="bg-[#FCEAEA] text-[#B54747] rounded-full px-3 py-1.5 text-[10px] font-semibold">
            Failed: {summary.failed}
          </span>
          <span className="bg-[#EDF0F3] text-[#64748B] rounded-full px-3 py-1.5 text-[10px] font-semibold">
            Created: {summary.created}
          </span>
        </div>

        {/* FILTERS */}
        <div className="bg-white border border-[#E6E3D9] rounded-xl p-3 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A958B]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tenant, landlord, property or UTR..."
                className="w-full border border-[#E6E3D9] rounded-lg pl-9 pr-3 py-2.5 text-xs outline-none focus:border-[#527C61]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-[#E6E3D9] rounded-lg px-3 py-2.5 text-xs bg-white outline-none focus:border-[#527C61]"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending_verification">
                Awaiting Verification
              </option>
              <option value="rejected">Rejected</option>
              <option value="failed">Failed</option>
              <option value="created">Created</option>
            </select>
          </div>

          <p className="text-[10px] text-[#8A958B] mt-2">
            Showing {filteredPayments.length} of {payments.length} transactions
          </p>
        </div>

        {/* PAYMENT LIST */}
        {filteredPayments.length === 0 ? (
          <div className="bg-white border border-[#E6E3D9] rounded-xl shadow-sm p-8 text-center">
            <CreditCard
              size={30}
              className="mx-auto text-[#8A958B]"
            />
            <h2 className="text-base font-bold text-[#242B26] mt-3">
              No transactions found
            </h2>
            <p className="text-sm text-[#68756A] mt-1">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE / TABLET CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:hidden gap-3">
              {filteredPayments.map((pay) => {
                const paymentDate = getPaymentDate(pay);

                return (
                  <div
                    key={pay._id}
                    className="bg-white border border-[#E6E3D9] rounded-xl p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={pay.tenant?.name} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#303B32] truncate">
                            {pay.tenant?.name || "N/A"}
                          </p>
                          <p className="text-[10px] text-[#8A958B] truncate">
                            {pay.tenant?.email || "No email"}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={pay.status} />
                    </div>

                    <div className="mt-3 px-3 py-2.5 rounded-lg bg-[#F7F8F5] flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] uppercase text-[#8A958B]">
                          Amount
                        </p>
                        <p className="text-xl font-bold text-[#244B3C]">
                          ₹{formatAmount(pay.amount)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase text-[#8A958B]">
                          Rent For
                        </p>
                        <p className="text-sm font-bold text-[#303B32]">
                          {getRentMonth(pay)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#8A958B]">Property</p>
                        <p className="text-xs font-semibold text-[#3C493F] truncate mt-1">
                          {pay.property?.title || "N/A"}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#8A958B]">Landlord</p>
                        <p className="text-xs font-semibold text-[#3C493F] truncate mt-1">
                          {pay.landlord?.name || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#EEEDE7] space-y-2">
                      <div className="flex justify-between gap-2 text-[10px]">
                        <span className="text-[#8A958B]">Payment Method</span>
                        <span className="font-semibold text-[#526056] capitalize">
                          {pay.paymentMethod?.replace("_", " ") || "N/A"}
                        </span>
                      </div>

                      {pay.transactionReference && (
                        <div className="flex justify-between gap-2 text-[10px]">
                          <span className="text-[#8A958B]">UTR / Reference</span>
                          <span className="font-semibold text-[#526056] break-all text-right">
                            {pay.transactionReference}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between gap-2 text-[10px]">
                        <span className="text-[#8A958B]">
                          {pay.status === "paid" ? "Approved On" : "Submitted On"}
                        </span>
                        <span className="font-medium text-[#526056]">
                          {formatDate(paymentDate)}
                        </span>
                      </div>

                      {pay.rejectionReason && (
                        <p className="text-[10px] text-[#B54747] bg-[#FCEAEA] rounded-lg p-2">
                          Rejection reason: {pay.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden xl:block bg-white border border-[#E6E3D9] rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-[#EAE9E2] flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#242B26]">
                    Payment Transactions
                  </h2>
                  <p className="text-xs text-[#68756A] mt-0.5">
                    Administrative monitoring · Read-only
                  </p>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-[#EAF2E9] text-[#3F7050] text-[10px] font-semibold">
                  ₹{formatAmount(summary.revenue)} approved revenue
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-[#F7F8F5] border-b border-[#E6E3D9]">
                      {[
                        "Tenant",
                        "Property",
                        "Landlord",
                        "Rent For",
                        "Amount",
                        "Method / UTR",
                        "Status",
                        "Date",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 text-[10px] font-semibold text-[#68756A] uppercase tracking-wider whitespace-nowrap"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F0EFE9]">
                    {filteredPayments.map((pay) => {
                      const paymentDate = getPaymentDate(pay);

                      return (
                        <tr
                          key={pay._id}
                          className="hover:bg-[#F8FAF6] transition"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Avatar name={pay.tenant?.name} />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#303B32]">
                                  {pay.tenant?.name || "N/A"}
                                </p>
                                <p className="text-[10px] text-[#8A958B] max-w-[140px] truncate">
                                  {pay.tenant?.email || ""}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <p className="text-xs font-semibold text-[#3C493F] max-w-[150px] truncate">
                              {pay.property?.title || "N/A"}
                            </p>
                            <p className="text-[10px] text-[#8A958B] mt-0.5">
                              {pay.property?.city || ""}
                            </p>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Avatar name={pay.landlord?.name} landlord />
                              <span className="text-xs font-medium text-[#3C493F]">
                                {pay.landlord?.name || "N/A"}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <p className="text-xs font-bold text-[#303B32] whitespace-nowrap">
                              {getRentMonth(pay)}
                            </p>
                          </td>

                          <td className="px-4 py-3">
                            <p className="text-xs font-bold text-[#244B3C] whitespace-nowrap">
                              ₹{formatAmount(pay.amount)}
                            </p>
                          </td>

                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-[#3C493F] capitalize">
                              {pay.paymentMethod?.replace("_", " ") || "N/A"}
                            </p>
                            <p className="text-[10px] text-[#8A958B] max-w-[130px] truncate mt-0.5">
                              {pay.transactionReference || "No reference"}
                            </p>
                          </td>

                          <td className="px-4 py-3">
                            <StatusBadge status={pay.status} />
                            {pay.rejectionReason && (
                              <p
                                title={pay.rejectionReason}
                                className="text-[10px] text-[#B54747] max-w-[140px] truncate mt-1"
                              >
                                {pay.rejectionReason}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="text-xs font-medium text-[#3C493F]">
                              {formatDate(paymentDate)}
                            </p>
                            <p className="text-[10px] text-[#8A958B] mt-0.5">
                              {pay.status === "paid" ? "Approved" : "Submitted"}{" "}
                              · {formatTime(paymentDate)}
                            </p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <p className="text-[10px] text-[#8A958B] text-center pb-2">
          Admin access is limited to monitoring payment records. Payment
          verification is handled by the respective landlord.
        </p>
      </div>
    </div>
  );
};

export default Payments;

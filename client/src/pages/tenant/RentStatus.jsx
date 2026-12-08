
import React, { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Home,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Wallet,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios.js";

const RentStatus = () => {
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paid, setPaid] = useState(false);
  const [pendingMonths, setPendingMonths] = useState([]);
  const [nextDue, setNextDue] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);

  useEffect(() => {
    getTenantProperty();
  }, []);

  const getTenantProperty = async () => {
    try {
      setLoading(true);

      const { data } = await api.get("/property/tenant-property");

      setProperty(data.property);

      if (data.property?._id) {
        const res = await api.get(
          `/property/pending-rent?propertyId=${data.property._id}`
        );

        const unpaidMonths = res.data.pendingMonths || [];

        setPaid(!res.data.pending);
        setPendingMonths(unpaidMonths);
        setNextDue(res.data.nextDue || null);

        // Check whether the oldest unpaid month is awaiting verification.
        if (unpaidMonths.length > 0) {
          try {
            const historyResponse = await api.get("/payment/history");
            const payments = historyResponse.data.payments || [];

            const existingPending = payments.find((payment) => {
              const paymentPropertyId =
                payment.property?._id || payment.property;

              return (
                String(paymentPropertyId) === String(data.property._id) &&
                payment.month === unpaidMonths[0].month &&
                payment.year === unpaidMonths[0].year &&
                payment.status === "pending_verification"
              );
            });

            setPendingPayment(existingPending || null);
          } catch (historyError) {
            console.error(
              "Unable to check payment history:",
              historyError
            );
            setPendingPayment(null);
          }
        } else {
          setPendingPayment(null);
        }
      } else {
        setPaid(false);
        setPendingMonths([]);
        setNextDue(null);
        setPendingPayment(null);
      }
    } catch (error) {
      console.error("Unable to load rent status:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatMonthYear = (month, year, style = "short") =>
    new Date(year, month - 1).toLocaleString("en-US", {
      month: style,
      year: "numeric",
    });

  // Navigate to the manual payment page.
  const handlePayment = () => {
    if (!property?._id || paid || pendingPayment) return;

    navigate("/tenant/pay");
  };

  // Billing month = oldest unpaid month.
  const billing = nextDue
    ? new Date(nextDue.year, nextDue.month - 1)
    : new Date();

  const currentMonth = billing.toLocaleString("en-US", {
    month: "long",
  });

  const currentYear = billing.getFullYear();

  if (loading) {
    return (
      <div className="bg-[#F7F8F5] px-3 py-4 sm:px-5">
        <div className="mx-auto max-w-7xl animate-pulse">
          <div className="mb-4 h-7 w-44 rounded bg-[#E6E9E1]" />

          <div className="grid gap-3 lg:grid-cols-3">
            <div className="h-64 rounded-2xl bg-white lg:col-span-2" />
            <div className="h-64 rounded-2xl bg-white" />
          </div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center bg-[#F7F8F5] px-4 py-6">
        <div className="w-full max-w-sm rounded-2xl border border-[#E6E3D9] bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-[#EAF0E8] text-[#244B3C]">
            <Home size={30} />
          </div>

          <h2 className="text-xl font-bold text-[#242B26]">
            No Property Assigned
          </h2>

          <p className="mt-2 text-sm text-[#68756A]">
            You don't have a rental property assigned to your account yet.
          </p>
        </div>
      </div>
    );
  }

  // Determine current payment status.
  const paymentStatus = paid
    ? "paid"
    : pendingPayment
      ? "pending"
      : "due";

  return (
    <div className="bg-[#F7F8F5] px-3 py-3 sm:px-5 sm:py-4">
      <main className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#527C61]">
              Tenant Portal
            </p>

            <h1 className="text-xl font-bold leading-tight text-[#242B26] sm:text-2xl">
              Monthly Rent
            </h1>

            <p className="mt-1 text-xs text-[#68756A]">
              Manage your rental payments.
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              paymentStatus === "paid"
                ? "border-[#DCE7DA] bg-[#EAF0E8] text-[#244B3C]"
                : paymentStatus === "pending"
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-[#EBDDBB] bg-[#FBF4E5] text-[#946B25]"
            }`}
          >
            {paymentStatus === "paid" ? (
              <CheckCircle2 size={14} />
            ) : (
              <Clock3 size={14} />
            )}

            {paymentStatus === "paid"
              ? "Paid"
              : paymentStatus === "pending"
                ? "Awaiting Verification"
                : "Payment Due"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {/* Main Payment Card */}
          <section className="overflow-hidden rounded-2xl border border-[#E6E3D9] bg-white shadow-sm lg:col-span-2">
            {/* Rent Banner */}
            <div className="relative overflow-hidden bg-[#244B3C] px-4 py-4 text-white sm:px-5">
              <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full bg-white/[0.06]" />
              <div className="absolute -bottom-16 right-24 h-32 w-32 rounded-full bg-white/[0.05]" />

              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-white/70">
                    Payment for
                  </p>

                  <h2 className="mt-0.5 text-xl font-bold sm:text-2xl">
                    {currentMonth} {currentYear}
                  </h2>
                </div>

                <div className="text-right">
                  <p className="text-xs text-white/70">Monthly Rent</p>

                  <div className="mt-0.5 flex items-center justify-end gap-1">
                    <IndianRupee size={21} />

                    <span className="text-3xl font-extrabold">
                      {Number(property.rent || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#242B26]">
                  Payment Details
                </h3>

                <span className="text-[11px] text-[#879187]">
                  {paid ? "All months cleared" : "Oldest unpaid month"}
                </span>
              </div>

              {/* Payment Information */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E3D9] bg-[#FAFBF8] p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF0E8] text-[#244B3C]">
                    <Home size={17} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] text-[#879187]">Property</p>

                    <p className="truncate text-xs font-semibold text-[#344239]">
                      {property.title}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E3D9] bg-[#FAFBF8] p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF0E8] text-[#244B3C]">
                    <CalendarDays size={17} />
                  </div>

                  <div>
                    <p className="text-[10px] text-[#879187]">
                      Billing Period
                    </p>

                    <p className="text-xs font-semibold text-[#344239]">
                      {currentMonth} {currentYear}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex items-center gap-2.5 rounded-xl border p-3 ${
                    paymentStatus === "paid"
                      ? "border-[#DCE7DA] bg-[#F2F6F0]"
                      : paymentStatus === "pending"
                        ? "border-blue-200 bg-blue-50"
                        : "border-[#EBDDBB] bg-[#FBF7ED]"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      paymentStatus === "paid"
                        ? "bg-[#E0EBDD] text-[#244B3C]"
                        : paymentStatus === "pending"
                          ? "bg-white text-blue-600"
                          : "bg-[#F5EACD] text-[#946B25]"
                    }`}
                  >
                    {paymentStatus === "paid" ? (
                      <CheckCircle2 size={17} />
                    ) : (
                      <Clock3 size={17} />
                    )}
                  </div>

                  <div>
                    <p className="text-[10px] text-[#879187]">Status</p>

                    <p
                      className={`text-xs font-bold ${
                        paymentStatus === "paid"
                          ? "text-[#244B3C]"
                          : paymentStatus === "pending"
                            ? "text-blue-700"
                            : "text-[#946B25]"
                      }`}
                    >
                      {paymentStatus === "paid"
                        ? "Completed"
                        : paymentStatus === "pending"
                          ? "Awaiting Verification"
                          : "Payment Pending"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pending verification details */}
              {pendingPayment && (
                <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                  <div className="flex items-center gap-2 font-bold">
                    <Clock3 size={15} />
                    Payment submitted successfully
                  </div>

                  <p className="mt-1">
                    Transaction ID:{" "}
                    <strong>
                      {pendingPayment.transactionReference}
                    </strong>
                  </p>

                  <p>
                    Your landlord must verify the payment before your rent is
                    marked as paid.
                  </p>
                </div>
              )}

              {/* Overdue notice */}
              {pendingMonths.length > 1 && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F0D7D1] bg-[#F8EAE6] p-3 text-xs leading-5 text-[#A64B43]">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />

                  <p>
                    You have {pendingMonths.length} unpaid months:{" "}
                    {pendingMonths
                      .map((m) => formatMonthYear(m.month, m.year))
                      .join(", ")}
                    . Pay the oldest month first; the next one will appear
                    after each payment is approved.
                  </p>
                </div>
              )}

              {/* Payment Button */}
              <button
                disabled={paid || !!pendingPayment}
                onClick={handlePayment}
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition ${
                  paid
                    ? "cursor-not-allowed bg-[#A8BDA5]"
                    : pendingPayment
                      ? "cursor-not-allowed bg-blue-400"
                      : "bg-[#244B3C] hover:bg-[#193A2E] active:scale-[0.99]"
                }`}
              >
                {paid ? (
                  <>
                    <CheckCircle2 size={17} />
                    All Rent Paid
                  </>
                ) : pendingPayment ? (
                  <>
                    <Clock3 size={17} />
                    Awaiting Landlord Verification
                  </>
                ) : (
                  <>
                    <CreditCard size={17} />
                    Pay {currentMonth} Rent
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Side Information */}
          <aside className="flex flex-col gap-3">
            {/* Payment Status */}
            <div
              className={`rounded-2xl border p-4 ${
                paymentStatus === "paid"
                  ? "border-[#DCE7DA] bg-[#EAF0E8]"
                  : paymentStatus === "pending"
                    ? "border-blue-200 bg-blue-50"
                    : "border-[#EBDDBB] bg-[#FBF4E5]"
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#244B3C]">
                  {paymentStatus === "paid" ? (
                    <CheckCircle2 size={19} />
                  ) : paymentStatus === "pending" ? (
                    <Clock3 size={19} />
                  ) : (
                    <Wallet size={19} />
                  )}
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B887D]">
                    Current Status
                  </p>

                  <h3
                    className={`text-sm font-bold ${
                      paymentStatus === "paid"
                        ? "text-[#244B3C]"
                        : paymentStatus === "pending"
                          ? "text-blue-700"
                          : "text-[#946B25]"
                    }`}
                  >
                    {paymentStatus === "paid"
                      ? "Payment Complete"
                      : paymentStatus === "pending"
                        ? "Awaiting Verification"
                        : "Payment Due"}
                  </h3>
                </div>
              </div>

              <p className="mt-2 text-xs leading-5 text-[#68756A]">
                {paymentStatus === "paid"
                  ? "Your rent is fully paid up to the current month."
                  : paymentStatus === "pending"
                    ? "Your landlord is checking the transaction. Your rent will be updated after approval."
                    : pendingMonths.length > 1
                      ? `${pendingMonths.length} months of rent are pending. Please clear them starting with ${currentMonth} ${currentYear}.`
                      : "Your monthly rent payment is pending. Please complete it before your due date."}
              </p>
            </div>

            {/* Property Summary */}
            <div className="rounded-2xl border border-[#E6E3D9] bg-white p-4 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#879187]">
                Rental Property
              </p>

              <h3 className="mt-1 text-sm font-bold text-[#242B26]">
                {property.title}
              </h3>

              <div className="mt-2 flex items-start gap-2 text-xs leading-5 text-[#68756A]">
                <MapPin size={15} className="mt-0.5 shrink-0 text-[#527C61]" />

                <p>
                  {property.address}
                  {property.city && `, ${property.city}`}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#E6E3D9] pt-3">
                <span className="text-xs text-[#68756A]">Monthly Rent</span>

                <span className="flex items-center text-sm font-bold text-[#244B3C]">
                  <IndianRupee size={14} />
                  {Number(property.rent || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Security Note */}
            <div className="flex items-start gap-3 rounded-2xl border border-[#E6E3D9] bg-white p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF0E8] text-[#244B3C]">
                <ShieldCheck size={19} />
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#344239]">
                  Direct Rent Transfer
                </h3>

                <p className="mt-1 text-[11px] leading-4 text-[#68756A]">
                  Payments are transferred directly to your assigned landlord.
                  Your landlord verifies the actual bank credit before
                  confirming your rent payment.
                </p>
              </div>
            </div>
          </aside>
        </div>

        <p className="mt-3 text-center text-[10px] text-[#879187]">
          Keep your payment confirmation for your records.
        </p>
      </main>
    </div>
  );
};

export default RentStatus;

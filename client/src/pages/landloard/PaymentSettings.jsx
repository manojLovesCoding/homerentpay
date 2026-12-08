import React, { useEffect, useState } from "react";
import axios from "../../api/axios";

const PaymentSettings = () => {
  const [formData, setFormData] = useState({
    upiId: "",
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get("/payment/payment-profile");

        if (response.data.success && response.data.profile) {
          setFormData({
            upiId: response.data.profile.upiId || "",
            accountHolderName: response.data.profile.accountHolderName || "",
            bankName: response.data.profile.bankName || "",
            accountNumber: response.data.profile.accountNumber || "",
            ifscCode: response.data.profile.ifscCode || "",
          });
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load payment settings.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.put("/payment/payment-profile", formData);

      setMessage(
        response.data.message || "Payment details saved successfully.",
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save payment details.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        Loading payment settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#244B3C]">Payment Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Add your UPI and bank details so your assigned tenants can transfer
          rent directly to you.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
      >
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              UPI Payment Details
            </h2>
            <p className="text-sm text-gray-500">
              Tenants can transfer rent using your UPI ID.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              UPI ID
            </label>
            <input
              type="text"
              name="upiId"
              value={formData.upiId}
              onChange={handleChange}
              placeholder="example@okaxis"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-[#527C61] focus:ring-2 focus:ring-[#527C61]/20"
            />
          </div>
        </section>

        <div className="border-t border-gray-100" />

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Bank Account Details
            </h2>
            <p className="text-sm text-gray-500">
              Tenants can also transfer rent directly to your bank account.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Account Holder Name
            </label>
            <input
              type="text"
              name="accountHolderName"
              value={formData.accountHolderName}
              onChange={handleChange}
              placeholder="Account holder name"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-[#527C61] focus:ring-2 focus:ring-[#527C61]/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Bank Name
            </label>
            <input
              type="text"
              name="bankName"
              value={formData.bankName}
              onChange={handleChange}
              placeholder="e.g. State Bank of India"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-[#527C61] focus:ring-2 focus:ring-[#527C61]/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Account Number
            </label>
            <input
              type="text"
              inputMode="numeric"
              name="accountNumber"
              value={formData.accountNumber}
              onChange={handleChange}
              placeholder="Enter bank account number"
              autoComplete="off"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-[#527C61] focus:ring-2 focus:ring-[#527C61]/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              IFSC Code
            </label>
            <input
              type="text"
              name="ifscCode"
              value={formData.ifscCode}
              onChange={handleChange}
              placeholder="e.g. SBIN0001234"
              maxLength={11}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 uppercase outline-none focus:border-[#527C61] focus:ring-2 focus:ring-[#527C61]/20"
            />
          </div>
        </section>

        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Keep your payment details accurate. Only tenants assigned to your
          properties should receive these details. Never share your UPI PIN,
          bank password or OTP.
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-[#244B3C] px-5 py-3 font-semibold text-white transition hover:bg-[#19392D] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {saving ? "Saving..." : "Save Payment Details"}
        </button>
      </form>
    </div>
  );
};

export default PaymentSettings;

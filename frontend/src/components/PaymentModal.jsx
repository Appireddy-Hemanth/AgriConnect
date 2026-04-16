import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, IndianRupee, CreditCard, Wallet, Building2, CheckCircle, AlertCircle, ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "./ui";

const PAYMENT_METHODS = [
  { id: "wallet", label: "Wallet", icon: Wallet, description: "Pay from wallet balance" },
  { id: "upi", label: "UPI", icon: Wallet, description: "Google Pay, PhonePe, Paytm" },
  { id: "card", label: "Card", icon: CreditCard, description: "Debit/Credit Card" },
  { id: "netbanking", label: "Net Banking", icon: Building2, description: "Internet Banking" },
  { id: "cash", label: "Cash", icon: IndianRupee, description: "Pay in Cash" },
];

export default function PaymentModal({ work, onClose, onPaymentComplete, walletBalance = 0 }) {
  // Steps: 'method' → 'otp' → 'success'
  const [step, setStep] = useState("method");
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState("");

  // OTP state
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [serverOtp, setServerOtp] = useState(null);
  const [otpTimer, setOtpTimer] = useState(0);
  const [paymentData, setPaymentData] = useState(null);
  const otpRefs = useRef([]);

  const API_BASE = import.meta.env.VITE_API_BASE;

  // OTP countdown timer
  useEffect(() => {
    if (otpTimer <= 0) return;
    const interval = setInterval(() => setOtpTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [otpTimer]);

  // Calculate total amount
  const getTotalAmount = () => {
    if (work.price_final) return Number(work.price_final);
    if (work.total_amount) return Number(work.total_amount);
    const payment = work.payment || {};
    const details = work.details || {};
    if (payment.totalAmount) return Number(payment.totalAmount);
    if (payment.amountPerAcre && details.acres) return Number(payment.amountPerAcre) * Number(details.acres);
    if (payment.amountPerLabour && details.numberOfLabourers) return Number(payment.amountPerLabour) * Number(details.numberOfLabourers);
    return work.price_original || 0;
  };

  const totalAmount = getTotalAmount();

  // Step 1: Initiate payment → escrow + get OTP
  const handleInitiatePayment = async () => {
    if (!selectedMethod) {
      setError("Please select a payment method");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          workId: work.id,
          amount: totalAmount,
          paymentMethod: selectedMethod,
          notes: notes || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Payment initiation failed");

      setPaymentData(data);
      setServerOtp(data.otp);
      setOtpTimer(600);
      setStep("otp");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP digit input
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // Step 2: Verify OTP → complete payment
  const handleVerifyOtp = async () => {
    const otpString = otp.join("");
    if (otpString.length !== 6) {
      setError("Please enter the complete 6-digit OTP");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ workId: work.id, otp: otpString })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "OTP verification failed");

      setStep("success");
      setTimeout(() => {
        onPaymentComplete?.(data);
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.message);
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ workId: work.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to resend OTP");
      setServerOtp(data.otp);
      setOtpTimer(600);
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!work) return null;

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={step === "method" ? onClose : undefined}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-500 to-secondary-500 p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-display font-semibold">
                  {step === "otp" ? "Verify Payment" : "Payment"}
                </h2>
                <p className="text-white/80 text-sm mt-1">
                  {work.work_type}
                  {step === "otp" && " • Enter OTP to confirm"}
                </p>
              </div>
              {step === "method" && (
                <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            {/* Step indicator */}
            <div className="flex items-center gap-2 mt-4">
              {["method", "otp", "success"].map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold ${
                    step === s ? "bg-white text-primary-600" :
                    ["method", "otp", "success"].indexOf(step) > i ? "bg-white/80 text-primary-600" :
                    "bg-white/30 text-white"
                  }`}>
                    {i + 1}
                  </div>
                  {i < 2 && <div className={`w-8 h-0.5 ${["method", "otp", "success"].indexOf(step) > i ? "bg-white/80" : "bg-white/30"}`} />}
                </div>
              ))}
              <span className="text-white/70 text-xs ml-2">
                {step === "method" ? "Select Method" : step === "otp" ? "Verify OTP" : "Done"}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* SUCCESS STEP */}
            {step === "success" ? (
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-8">
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Payment Successful!</h3>
                <p className="text-slate-600 dark:text-slate-400 mt-2">₹{totalAmount.toLocaleString()} paid successfully</p>
                <p className="text-sm text-green-600 dark:text-green-400 mt-1">Amount released to provider's wallet</p>
              </motion.div>

            /* OTP STEP */
            ) : step === "otp" ? (
              <>
                {/* Amount Summary */}
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-slate-400">Amount in Escrow</span>
                    <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">₹{totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <ShieldCheck className="w-4 h-4 text-amber-500" />
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Amount held securely. Enter OTP to release to provider.
                    </span>
                  </div>
                </div>

                {/* OTP Display (demo) */}
                {serverOtp && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3 mb-4">
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      📱 Demo: Your OTP is <span className="font-mono text-lg font-bold">{serverOtp}</span>
                    </p>
                    <p className="text-xs text-blue-500 dark:text-blue-500 mt-0.5">In production, this would be sent via SMS</p>
                  </div>
                )}

                {/* OTP Input */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Enter 6-digit OTP</label>
                  <div className="flex justify-center gap-2">
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => otpRefs.current[i] = el}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        className="w-11 h-12 text-center text-xl font-mono font-bold rounded-xl border-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all"
                      />
                    ))}
                  </div>
                </div>

                {/* Timer & Resend */}
                <div className="text-center mb-4">
                  {otpTimer > 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      OTP expires in <span className="font-mono font-semibold text-primary-600">{formatTime(otpTimer)}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-red-500">OTP expired</p>
                  )}
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading || otpTimer > 540}
                    className="mt-2 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 mx-auto"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Resend OTP
                  </button>
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl mb-4">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                {/* Actions */}
                <Button onClick={handleVerifyOtp} loading={loading} className="w-full" icon={ShieldCheck}>
                  Verify & Complete Payment
                </Button>
              </>

            /* METHOD STEP */
            ) : (
              <>
                {/* Amount Summary */}
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-slate-400">Total Amount</span>
                    <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">₹{totalAmount.toLocaleString()}</span>
                  </div>
                  {work.assignee_name && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                      Paying to: <span className="font-medium">{work.assignee_name}</span>
                    </p>
                  )}
                  {work.price_original && work.price_final && work.price_final !== work.price_original && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Original: ₹{Number(work.price_original).toLocaleString()}
                      {work.price_final > work.price_original ? (
                        <span className="text-red-500 ml-2">(+₹{(work.price_final - work.price_original).toLocaleString()} negotiated)</span>
                      ) : (
                        <span className="text-green-500 ml-2">(-₹{(work.price_original - work.price_final).toLocaleString()} discount)</span>
                      )}
                    </p>
                  )}
                </div>

                {/* Payment Methods */}
                <div className="space-y-3 mb-6">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Select Payment Method</label>
                  <div className="grid grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((method) => {
                      const isWallet = method.id === "wallet";
                      const insufficientFunds = isWallet && walletBalance < totalAmount;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => !insufficientFunds && setSelectedMethod(method.id)}
                          disabled={insufficientFunds}
                          className={`p-3 rounded-xl border-2 transition-all text-left ${
                            insufficientFunds
                              ? "border-slate-200 dark:border-slate-700 opacity-50 cursor-not-allowed"
                              : selectedMethod === method.id
                                ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                                : "border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700"
                          }`}
                        >
                          <method.icon className={`w-5 h-5 mb-1 ${selectedMethod === method.id ? "text-primary-500" : "text-slate-500 dark:text-slate-400"}`} />
                          <p className={`font-medium text-sm ${selectedMethod === method.id ? "text-primary-700 dark:text-primary-300" : "text-slate-700 dark:text-slate-300"}`}>
                            {method.label}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {isWallet ? `Balance: ₹${walletBalance.toLocaleString()}` : method.description}
                          </p>
                          {insufficientFunds && <p className="text-xs text-red-500 mt-1">Low balance</p>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Notes */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Notes (optional)</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes for this payment..."
                    rows={2}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all resize-none"
                  />
                </div>

                {/* Escrow info */}
                <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/15 text-amber-700 dark:text-amber-400 rounded-xl mb-4">
                  <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-semibold">Secure Escrow Payment</p>
                    <p className="mt-0.5">Amount will be held safely. You'll receive an OTP to verify and release payment to the provider.</p>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl mb-4">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  <Button variant="outline" onClick={onClose} className="flex-1" disabled={loading}>Cancel</Button>
                  <Button onClick={handleInitiatePayment} loading={loading} className="flex-1" icon={IndianRupee}>
                    Pay ₹{totalAmount.toLocaleString()}
                  </Button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

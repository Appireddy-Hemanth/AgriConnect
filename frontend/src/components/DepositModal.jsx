import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, IndianRupee, CreditCard, Wallet, Building2, CheckCircle, AlertCircle, Plus } from "lucide-react";
import { Button } from "./ui";

const DEPOSIT_METHODS = [
  { id: "upi", label: "UPI", icon: Wallet, description: "Google Pay, PhonePe, Paytm" },
  { id: "card", label: "Card", icon: CreditCard, description: "Debit/Credit Card" },
  { id: "netbanking", label: "Net Banking", icon: Building2, description: "Internet Banking" },
];

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export default function DepositModal({ onClose, onDepositComplete, currentBalance = 0 }) {
  const [amount, setAmount] = useState("");
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [newBalance, setNewBalance] = useState(null);

  const API_BASE = import.meta.env.VITE_API_BASE;

  const handleDeposit = async () => {
    if (!amount || Number(amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    if (!selectedMethod) {
      setError("Please select a payment method");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/wallet/deposit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: Number(amount),
          paymentMethod: selectedMethod
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Deposit failed");
      }

      setSuccess(true);
      setNewBalance(data.balance);
      setTimeout(() => {
        onDepositComplete?.(data);
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-display font-semibold flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Add Money
                </h2>
                <p className="text-white/80 text-sm mt-1">
                  Current Balance: ₹{Number(currentBalance).toLocaleString()}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {success ? (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center py-8"
              >
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Deposit Successful!</h3>
                <p className="text-slate-600 dark:text-slate-400 mt-2">
                  ₹{Number(amount).toLocaleString()} added to your wallet
                </p>
                <p className="text-lg font-bold text-green-600 dark:text-green-400 mt-2">
                  New Balance: ₹{Number(newBalance).toLocaleString()}
                </p>
              </motion.div>
            ) : (
              <>
                {/* Amount Input */}
                <div className="mb-5">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Enter Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => { setAmount(e.target.value); setError(null); }}
                      placeholder="0"
                      min="1"
                      className="w-full pl-10 pr-4 py-4 text-2xl font-bold rounded-xl border-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-300 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Quick Amount Buttons */}
                <div className="mb-6">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Quick Select
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((qa) => (
                      <button
                        key={qa}
                        type="button"
                        onClick={() => { setAmount(String(qa)); setError(null); }}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                          Number(amount) === qa
                            ? "bg-green-500 text-white shadow-lg shadow-green-500/30"
                            : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 dark:hover:text-green-400"
                        }`}
                      >
                        ₹{qa.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payment Methods */}
                <div className="space-y-3 mb-6">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {DEPOSIT_METHODS.map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => { setSelectedMethod(method.id); setError(null); }}
                        className={`p-3 rounded-xl border-2 transition-all text-center ${
                          selectedMethod === method.id
                            ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                            : "border-slate-200 dark:border-slate-600 hover:border-green-300 dark:hover:border-green-700"
                        }`}
                      >
                        <method.icon className={`w-5 h-5 mx-auto mb-1 ${
                          selectedMethod === method.id
                            ? "text-green-500"
                            : "text-slate-500 dark:text-slate-400"
                        }`} />
                        <p className={`font-medium text-xs ${
                          selectedMethod === method.id
                            ? "text-green-700 dark:text-green-300"
                            : "text-slate-700 dark:text-slate-300"
                        }`}>
                          {method.label}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview */}
                {amount && Number(amount) > 0 && (
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 mb-5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Current Balance</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">₹{Number(currentBalance).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm mt-1">
                      <span className="text-slate-600 dark:text-slate-400">Adding</span>
                      <span className="font-medium text-green-600 dark:text-green-400">+ ₹{Number(amount).toLocaleString()}</span>
                    </div>
                    <div className="border-t border-green-200 dark:border-green-800 my-2"></div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">New Balance</span>
                      <span className="text-lg font-bold text-green-600 dark:text-green-400">
                        ₹{(Number(currentBalance) + Number(amount)).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl mb-4">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="flex-1"
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleDeposit}
                    loading={loading}
                    className="flex-1 !bg-green-500 hover:!bg-green-600"
                    icon={Plus}
                  >
                    {amount && Number(amount) > 0 
                      ? `Add ₹${Number(amount).toLocaleString()}`
                      : "Add Money"
                    }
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

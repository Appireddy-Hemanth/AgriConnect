import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, 
  IndianRupee, 
  Send, 
  MessageSquare, 
  TrendingDown, 
  TrendingUp,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader,
  ArrowRight
} from "lucide-react";
import VoiceMicButton from "./VoiceMicButton.jsx";

const statusConfig = {
  active: { color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400", label: "Active" },
  agreed: { color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", label: "Agreed" },
  rejected: { color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", label: "Rejected" },
  expired: { color: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400", label: "Expired" }
};

export default function BargainModal({ 
  isOpen, 
  onClose, 
  work, 
  existingNegotiation,
  onSubmit,
  onRespond,
  isLoading 
}) {
  const [offerPrice, setOfferPrice] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [respondingAction, setRespondingAction] = useState(null);

  const originalPrice = work?.price_original || 
    work?.payment?.totalAmount || 
    (work?.payment?.amountPerLabour * (work?.details?.numberOfLabourers || 1)) ||
    (work?.payment?.amountPerAcre * (work?.details?.acres || 1)) ||
    0;

  const currentOffer = existingNegotiation?.current_offer_price;
  const roundCount = existingNegotiation?.round_count || 0;
  const maxRounds = work?.max_negotiation_rounds || 3;
  const isMyTurn = existingNegotiation ? 
    (existingNegotiation.last_offer_by !== "provider") : true;
  const negotiationStatus = existingNegotiation?.status;

  useEffect(() => {
    if (isOpen) {
      setOfferPrice("");
      setMessage("");
      setError("");
      setRespondingAction(null);
    }
  }, [isOpen]);

  const calculateDifference = () => {
    if (!offerPrice) return null;
    const offer = parseFloat(offerPrice);
    const diff = offer - originalPrice; // Positive means demanding more
    const percentage = ((Math.abs(diff) / originalPrice) * 100).toFixed(1);
    return { amount: diff, percentage, isHigher: diff > 0 };
  };

  const difference = calculateDifference();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const price = parseFloat(offerPrice);
    if (!price || price <= 0) {
      setError("Please enter a valid offer price");
      return;
    }

    try {
      await onSubmit({ 
        workId: work.id, 
        offerPrice: price, 
        message: message.trim() || null 
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to send offer");
    }
  };

  // Handle accept/reject response
  const handleRespond = async (action) => {
    if (!onRespond || !existingNegotiation) return;
    
    setRespondingAction(action);
    setError("");
    try {
      await onRespond({
        negotiationId: existingNegotiation.id,
        action,
        counterPrice: action === "counter" ? parseFloat(offerPrice) : null,
        message: message.trim() || null
      });
      onClose();
    } catch (err) {
      setError(err.message || `Failed to ${action}`);
    } finally {
      setRespondingAction(null);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative p-6 bg-gradient-to-r from-primary-500 to-primary-600">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-white">
              {existingNegotiation ? "Negotiation Details" : "Start Bargain"}
            </h2>
            <p className="text-primary-100 text-sm mt-1">
              {work?.work_type} - {work?.category === "labour" ? "Labour Work" : "Machine Work"}
            </p>
          </div>

          {/* Body */}
          <div className="p-6 space-y-6">
            {/* Price Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-2xl">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Original Price</p>
                <p className="text-2xl font-bold text-gray-800 dark:text-white flex items-center">
                  <IndianRupee className="w-5 h-5" />
                  {originalPrice.toLocaleString()}
                </p>
              </div>
              
              {existingNegotiation && (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/30 rounded-2xl">
                  <p className="text-sm text-blue-600 dark:text-blue-400 mb-1">Current Offer</p>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-300 flex items-center">
                    <IndianRupee className="w-5 h-5" />
                    {currentOffer?.toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            {/* Negotiation Status */}
            {existingNegotiation && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusConfig[negotiationStatus]?.color}`}>
                      {statusConfig[negotiationStatus]?.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Clock className="w-4 h-4" />
                    Round {roundCount}/{maxRounds}
                  </div>
                </div>

                {/* Turn Indicator */}
                {negotiationStatus === "active" && (
                  <div className={`p-3 rounded-xl flex items-center gap-2 ${
                    isMyTurn 
                      ? "bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                      : "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                  }`}>
                    <AlertCircle className="w-5 h-5" />
                    <span className="text-sm font-medium">
                      {isMyTurn ? "Your turn to respond" : "Waiting for farmer's response"}
                    </span>
                  </div>
                )}

                {/* Farmer's Counter Offer Display - Show when farmer countered */}
                {existingNegotiation && isMyTurn && negotiationStatus === "active" && (
                  <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-700 dark:text-yellow-400 mb-2">Farmer's Counter Offer:</p>
                    <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-300 flex items-center gap-1">
                      <IndianRupee className="w-5 h-5" />
                      {currentOffer?.toLocaleString()}
                    </p>
                    {existingNegotiation.message && (
                      <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400 italic">
                        "{existingNegotiation.message}"
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Accept/Reject Buttons - Show when it's provider's turn to respond to farmer's counter */}
            {existingNegotiation && isMyTurn && negotiationStatus === "active" && onRespond && (
              <div className="space-y-4">
                {/* Quick Accept/Reject Actions */}
                <div className="flex gap-3">
                  <motion.button
                    type="button"
                    onClick={() => handleRespond("accept")}
                    disabled={isLoading || respondingAction}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-green-500/30 hover:shadow-xl transition-all"
                  >
                    {respondingAction === "accept" ? (
                      <Loader className="w-5 h-5 animate-spin" />
                    ) : (
                      <CheckCircle className="w-5 h-5" />
                    )}
                    Accept Offer
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={() => handleRespond("reject")}
                    disabled={isLoading || respondingAction}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-red-500/30 hover:shadow-xl transition-all"
                  >
                    {respondingAction === "reject" ? (
                      <Loader className="w-5 h-5 animate-spin" />
                    ) : (
                      <XCircle className="w-5 h-5" />
                    )}
                    Reject
                  </motion.button>
                </div>

                {/* Divider */}
                {roundCount < maxRounds && (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">or counter</span>
                    <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
                  </div>
                )}
              </div>
            )}

            {/* Offer Form - Only show if active negotiation and it's user's turn (with rounds left), or no existing negotiation */}
            {((!existingNegotiation) || (negotiationStatus === "active" && isMyTurn && roundCount < maxRounds)) && (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Offer Price Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Your Offer
                  </label>
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="number"
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      placeholder="Enter your offer price"
                      className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-all text-gray-800 dark:text-white"
                      min="1"
                      step="0.01"
                    />
                  </div>

                  {/* Difference Indicator */}
                  {difference && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex items-center gap-2 text-sm ${
                        difference.isHigher 
                          ? "text-green-600 dark:text-green-400"
                          : "text-orange-600 dark:text-orange-400"
                      }`}
                    >
                      {difference.isHigher ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span>
                        {difference.isHigher 
                          ? `Demanding: +₹${Math.abs(difference.amount).toLocaleString()} (+${difference.percentage}%)` 
                          : `Offering less: -₹${Math.abs(difference.amount).toLocaleString()} (-${difference.percentage}%)`
                        }
                      </span>
                    </motion.div>
                  )}
                </div>

                {/* Message */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Message (Optional)
                    </label>
                    <VoiceMicButton
                      onTranscript={(text) => setMessage(prev => (prev ? prev + ' ' : '') + text)}
                      size="sm"
                      placeholder="Speak your message..."
                    />
                  </div>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Add a note to the farmer..."
                    rows={3}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-all text-gray-800 dark:text-white resize-none"
                  />
                </div>

                {/* Error Message */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-3 bg-red-50 dark:bg-red-900/30 rounded-xl flex items-center gap-2 text-red-600 dark:text-red-400 text-sm"
                  >
                    <AlertCircle className="w-5 h-5" />
                    {error}
                  </motion.div>
                )}

                {/* Remaining Rounds */}
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <Clock className="w-4 h-4" />
                  <span>
                    {existingNegotiation 
                      ? `${maxRounds - roundCount} rounds remaining`
                      : `Maximum ${maxRounds} negotiation rounds`
                    }
                  </span>
                </div>

                {/* Submit Button */}
                <motion.button
                  type="submit"
                  disabled={isLoading || !offerPrice}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary-500/30 hover:shadow-xl transition-all"
                >
                  {isLoading ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Send Offer
                    </>
                  )}
                </motion.button>
              </form>
            )}

            {/* Agreed Status */}
            {negotiationStatus === "agreed" && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center py-4"
              >
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-3">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                  Price Agreed!
                </p>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  Final price: ₹{currentOffer?.toLocaleString()}
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="mt-4 px-6 py-2 bg-green-500 text-white font-medium rounded-xl flex items-center gap-2"
                >
                  Accept Work <ArrowRight className="w-4 h-4" />
                </motion.button>
              </motion.div>
            )}

            {/* Rejected/Expired Status */}
            {(negotiationStatus === "rejected" || negotiationStatus === "expired") && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center py-4"
              >
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-3">
                  <X className="w-8 h-8 text-gray-500" />
                </div>
                <p className="text-lg font-semibold text-gray-600 dark:text-gray-400">
                  Negotiation {negotiationStatus === "rejected" ? "Rejected" : "Expired"}
                </p>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  {negotiationStatus === "rejected" 
                    ? "The farmer declined this negotiation"
                    : "This negotiation has expired"
                  }
                </p>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

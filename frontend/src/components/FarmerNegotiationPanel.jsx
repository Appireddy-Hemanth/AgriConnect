import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageSquare, 
  IndianRupee, 
  Clock, 
  CheckCircle, 
  XCircle,
  User,
  Phone,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  Loader
} from "lucide-react";
import { Button } from "./ui";
import NegotiationStatusBadge, { NegotiationRoundCounter } from "./NegotiationStatusBadge";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function FarmerNegotiationPanel({ workId, onNegotiationUpdate, toast }) {
  const [negotiations, setNegotiations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [responding, setResponding] = useState(null);
  const [counterPrice, setCounterPrice] = useState("");
  const [counterMessage, setCounterMessage] = useState("");

  const fetchNegotiations = useCallback(async () => {
    if (!workId) return;
    
    setLoading(true);
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/negotiations/work/${workId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setNegotiations(data.negotiations || []);
      }
    } catch (err) {
      console.error("Failed to fetch negotiations", err);
    } finally {
      setLoading(false);
    }
  }, [workId]);

  useEffect(() => {
    fetchNegotiations();
  }, [fetchNegotiations]);

  const handleRespond = async (negotiationId, action, price = null) => {
    setResponding(negotiationId);
    try {
      const token = localStorage.getItem("agrilink_token");
      const body = { negotiationId, action };
      if (action === "counter" && price) {
        body.counterPrice = parseFloat(price);
        body.message = counterMessage.trim() || null;
      }

      const res = await fetch(`${API_BASE}/api/negotiations/respond`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to respond");
      }

      toast?.success(data.message || "Response sent!");
      fetchNegotiations();
      onNegotiationUpdate?.();
      setCounterPrice("");
      setCounterMessage("");
    } catch (err) {
      toast?.error(err.message);
    } finally {
      setResponding(null);
    }
  };

  const activeNegotiations = negotiations.filter(n => n.status === "active");
  const closedNegotiations = negotiations.filter(n => n.status !== "active");

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader className="w-6 h-6 animate-spin text-primary-500" />
      </div>
    );
  }

  if (negotiations.length === 0) {
    return (
      <div className="text-center py-8">
        <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
        <p className="text-slate-600 dark:text-slate-400">No negotiations for this work yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Active Negotiations */}
      {activeNegotiations.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3">Active Negotiations</h4>
          <div className="space-y-3">
            {activeNegotiations.map((neg) => (
              <motion.div
                key={neg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-white dark:bg-slate-800 rounded-2xl border-2 border-yellow-200 dark:border-yellow-800 shadow-sm"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                      <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-800 dark:text-white">
                        {neg.provider_name || neg.team_name}
                      </p>
                      {neg.phone && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {neg.phone}
                        </p>
                      )}
                    </div>
                  </div>
                  <NegotiationRoundCounter currentRound={neg.round_count} maxRounds={3} />
                </div>

                {/* Price Comparison */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Your Offer</p>
                    <p className="text-lg font-bold text-slate-800 dark:text-white">
                      ₹{neg.original_price?.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-xl">
                    <p className="text-xs text-yellow-600 dark:text-yellow-400">They Want</p>
                    <p className="text-lg font-bold text-yellow-700 dark:text-yellow-300 flex items-center gap-1">
                      ₹{neg.current_offer_price?.toLocaleString()}
                      {neg.current_offer_price > neg.original_price ? (
                        <TrendingUp className="w-4 h-4 text-red-500" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-green-500" />
                      )}
                    </p>
                  </div>
                </div>

                {/* Price Difference Indicator */}
                <div className={`mb-4 p-2 rounded-lg text-center ${
                  neg.current_offer_price > neg.original_price 
                    ? "bg-red-50 dark:bg-red-900/30" 
                    : "bg-green-50 dark:bg-green-900/30"
                }`}>
                  <p className={`text-sm ${
                    neg.current_offer_price > neg.original_price 
                      ? "text-red-600 dark:text-red-400" 
                      : "text-green-600 dark:text-green-400"
                  }`}>
                    {neg.current_offer_price > neg.original_price 
                      ? `Demanding Extra: +₹${(neg.current_offer_price - neg.original_price).toLocaleString()} (+${((neg.current_offer_price / neg.original_price - 1) * 100).toFixed(1)}%)`
                      : `Discount: ₹${(neg.original_price - neg.current_offer_price).toLocaleString()} (${((1 - neg.current_offer_price / neg.original_price) * 100).toFixed(1)}% off)`
                    }
                  </p>
                </div>

                {/* Turn Indicator */}
                <div className={`p-3 rounded-xl mb-4 flex items-center gap-2 ${
                  neg.last_offer_by === "provider" 
                    ? "bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                    : "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                }`}>
                  <AlertCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">
                    {neg.last_offer_by === "provider" 
                      ? "Waiting for your response" 
                      : "Waiting for provider's response"
                    }
                  </span>
                </div>

                {/* Message */}
                {neg.message && (
                  <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Provider's Message:</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 italic">"{neg.message}"</p>
                  </div>
                )}

                {/* Actions - Only show if it's farmer's turn */}
                {neg.last_offer_by === "provider" && (
                  <div className="space-y-3">
                    {/* Counter Offer Input */}
                    {neg.round_count < 3 && (
                      <div className="space-y-2">
                        <div className="relative">
                          <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type="number"
                            value={counterPrice}
                            onChange={(e) => setCounterPrice(e.target.value)}
                            placeholder="Enter counter price"
                            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          />
                        </div>
                        <input
                          type="text"
                          value={counterMessage}
                          onChange={(e) => setCounterMessage(e.target.value)}
                          placeholder="Add a message (optional)"
                          className="w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleRespond(neg.id, "reject")}
                        variant="danger"
                        size="sm"
                        className="flex-1"
                        icon={XCircle}
                        loading={responding === neg.id}
                      >
                        Reject
                      </Button>
                      {neg.round_count < 3 && (
                        <Button
                          onClick={() => handleRespond(neg.id, "counter", counterPrice)}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          icon={ArrowRight}
                          disabled={!counterPrice}
                          loading={responding === neg.id}
                        >
                          Counter
                        </Button>
                      )}
                      <Button
                        onClick={() => handleRespond(neg.id, "accept")}
                        size="sm"
                        className="flex-1"
                        icon={CheckCircle}
                        loading={responding === neg.id}
                      >
                        Accept
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Closed Negotiations */}
      {closedNegotiations.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3">Closed Negotiations</h4>
          <div className="space-y-2">
            {closedNegotiations.map((neg) => (
              <div
                key={neg.id}
                className={`p-3 rounded-xl flex items-center justify-between ${
                  neg.status === "agreed" 
                    ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800"
                    : "bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    neg.status === "agreed" 
                      ? "bg-green-100 dark:bg-green-900/30"
                      : "bg-slate-200 dark:bg-slate-700"
                  }`}>
                    {neg.status === "agreed" ? (
                      <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-slate-800 dark:text-white text-sm">
                      {neg.provider_name || neg.team_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {neg.status === "agreed" 
                        ? `Agreed: ₹${neg.current_offer_price?.toLocaleString()}`
                        : neg.status.charAt(0).toUpperCase() + neg.status.slice(1)
                      }
                    </p>
                  </div>
                </div>
                <NegotiationStatusBadge status={neg.status} size="xs" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

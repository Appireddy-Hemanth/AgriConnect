import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Star, Send, CheckCircle, ThumbsUp, Clock, MessageCircle, Wrench, Heart, AlertCircle, PenLine } from "lucide-react";
import StarRating from "./StarRating";
import { Button } from "./ui";
import VoiceMicButton from "./VoiceMicButton.jsx";
import { useTranslation } from "../hooks/useTranslation";

const API_BASE = import.meta.env.VITE_API_BASE;

const FEEDBACK_TAGS_LABOUR = [
  { id: "quality", label: "Work Quality", icon: ThumbsUp, color: "blue" },
  { id: "punctuality", label: "Punctuality", icon: Clock, color: "green" },
  { id: "behavior", label: "Good Behavior", icon: Heart, color: "pink" },
  { id: "skills", label: "Skilled Worker", icon: Wrench, color: "purple" },
  { id: "communication", label: "Good Communication", icon: MessageCircle, color: "orange" },
];

const FEEDBACK_TAGS_MACHINE = [
  { id: "quality", label: "Work Quality", icon: ThumbsUp, color: "blue" },
  { id: "punctuality", label: "On Time", icon: Clock, color: "green" },
  { id: "machineCondition", label: "Good Machine Condition", icon: Wrench, color: "purple" },
  { id: "behavior", label: "Professional", icon: Heart, color: "pink" },
  { id: "communication", label: "Good Communication", icon: MessageCircle, color: "orange" },
];

const TAG_COLORS = {
  blue: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700",
  green: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700",
  pink: "bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-400 border-pink-300 dark:border-pink-700",
  purple: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-700",
  orange: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-700",
};

const TAG_SELECTED = {
  blue: "bg-blue-500 text-white border-blue-500 shadow-lg shadow-blue-500/30",
  green: "bg-green-500 text-white border-green-500 shadow-lg shadow-green-500/30",
  pink: "bg-pink-500 text-white border-pink-500 shadow-lg shadow-pink-500/30",
  purple: "bg-purple-500 text-white border-purple-500 shadow-lg shadow-purple-500/30",
  orange: "bg-orange-500 text-white border-orange-500 shadow-lg shadow-orange-500/30",
};

export default function ReviewModal({ isOpen, onClose, work, onReviewSubmitted, isMandatory = false }) {
  const { language } = useTranslation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [feedback, setFeedback] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const isLabour = work?.category === "labour" || work?.assignee_role === "labour";
  const feedbackTags = isLabour ? FEEDBACK_TAGS_LABOUR : FEEDBACK_TAGS_MACHINE;

  const toggleTag = (tagId) => {
    setFeedback(prev => ({ ...prev, [tagId]: !prev[tagId] }));
    setError("");
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      setError("Please select a rating.");
      return;
    }

    if (!comment.trim()) {
      setError("Please write your feedback comment. This is required.");
      return;
    }

    if (comment.trim().length < 10) {
      setError("Please write at least 10 characters of feedback.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          work_id: work.id,
          reviewee_id: work.assignee_id,
          rating,
          comment: comment.trim(),
          feedback
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to submit review.");
      }

      setSubmitted(true);
      if (onReviewSubmitted) {
        onReviewSubmitted(data.review);
      }

      // Auto-close after showing success
      setTimeout(() => {
        handleClose();
      }, 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    // If mandatory, don't allow closing without submitting
    if (isMandatory && !submitted) {
      setError("Please complete your review before closing. Review is required after work completion.");
      return;
    }
    setRating(0);
    setComment("");
    setFeedback({});
    setSubmitted(false);
    setError("");
    onClose();
  };

  if (!isOpen) return null;

  const selectedTagCount = Object.values(feedback).filter(Boolean).length;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-lg bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                <Star className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white font-display">
                  Review & Feedback
                </h2>
                {isMandatory && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                    Required after work completion
                  </p>
                )}
              </div>
            </div>
            {!isMandatory && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleClose}
                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </motion.button>
            )}
          </div>

          {/* Scrollable Content */}
          <div className="p-6 overflow-y-auto flex-1">
            {submitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-8"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", damping: 10, stiffness: 200, delay: 0.1 }}
                >
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                </motion.div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                  Thank You!
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Your review and feedback have been submitted successfully.
                </p>
                <div className="mt-4 flex justify-center">
                  <StarRating rating={rating} readonly size="lg" showValue={false} />
                </div>
                {selectedTagCount > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 justify-center">
                    {feedbackTags.filter(t => feedback[t.id]).map(tag => (
                      <span key={tag.id} className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-xs font-medium">
                        {tag.label}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <>
                {/* Work Info + Rating Row */}
                <div className="mb-4 flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-2xl">
                  <div className="flex-1 min-w-0">
                    <p className="text-base font-semibold text-primary-600 dark:text-primary-400 truncate">
                      {work?.work_type}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isLabour ? "👷 Labour" : "🚜 Machine"}
                      {work?.location?.address ? ` • ${work.location.address}` : ""}
                    </p>
                  </div>
                </div>

                {/* Star Rating */}
                <div className="mb-4 text-center">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Rate Performance <span className="text-red-500">*</span>
                  </p>
                  <div className="flex justify-center">
                    <StarRating rating={rating} onRate={(r) => { setRating(r); setError(""); }} size="xl" showValue={false} />
                  </div>
                  {rating > 0 && (
                    <motion.p
                      key={rating}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400"
                    >
                      {rating === 1 && "Poor"}
                      {rating === 2 && "Fair"}
                      {rating === 3 && "Good"}
                      {rating === 4 && "Very Good"}
                      {rating === 5 && "Excellent!"}
                    </motion.p>
                  )}
                </div>

                {/* Written Feedback - Required */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                      <PenLine className="w-4 h-4" />
                      Write or Speak Your Feedback <span className="text-red-500">*</span>
                    </label>
                    <VoiceMicButton
                      language={language}
                      onTranscript={(text) => { setComment(prev => (prev ? prev + ' ' : '') + text); setError(''); }}
                      size="sm"
                      placeholder="Speak your feedback..."
                    />
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => { setComment(e.target.value); setError(""); }}
                    placeholder={isLabour 
                      ? "Type here... Describe the labour team's work quality, attendance, and overall experience..." 
                      : "Type here... Describe the machine performance, operator behavior, and overall experience..."
                    }
                    rows={4}
                    maxLength={500}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-500 bg-white dark:bg-slate-700 text-gray-800 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all resize-none text-sm"
                  />
                  <div className="flex justify-between mt-1">
                    <p className="text-xs text-slate-400">Min 10 characters required</p>
                    <p className={`text-xs ${comment.length >= 10 ? 'text-green-500' : 'text-slate-400'}`}>
                      {comment.length}/500
                    </p>
                  </div>
                </div>

                {/* Feedback Tags */}
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    What went well? <span className="text-xs text-slate-400">(Optional - select any)</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {feedbackTags.map((tag) => (
                      <motion.button
                        key={tag.id}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleTag(tag.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border-2 text-xs font-medium transition-all ${
                          feedback[tag.id]
                            ? TAG_SELECTED[tag.color]
                            : TAG_COLORS[tag.color]
                        }`}
                      >
                        <tag.icon className="w-3.5 h-3.5" />
                        {tag.label}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl mb-4"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </motion.div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  {!isMandatory && (
                    <Button
                      variant="ghost"
                      onClick={handleClose}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    onClick={handleSubmit}
                    loading={loading}
                    disabled={rating === 0 || !comment.trim()}
                    className={isMandatory ? "w-full" : "flex-1"}
                    icon={Send}
                  >
                    Submit Review & Feedback
                  </Button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

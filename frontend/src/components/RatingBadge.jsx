import { motion } from "framer-motion";
import { Star } from "lucide-react";

export default function RatingBadge({ averageRating = 0, totalReviews = 0, size = "md" }) {
  if (totalReviews === 0) {
    return (
      <span className="text-xs text-slate-400 dark:text-slate-500 italic">
        No ratings yet
      </span>
    );
  }

  const sizeConfig = {
    sm: { badge: "px-2 py-1 text-xs gap-1", star: "w-3 h-3" },
    md: { badge: "px-3 py-1.5 text-sm gap-1.5", star: "w-4 h-4" },
    lg: { badge: "px-4 py-2 text-base gap-2", star: "w-5 h-5" },
  };

  const config = sizeConfig[size] || sizeConfig.md;

  const ratingColor =
    averageRating >= 4
      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
      : averageRating >= 3
      ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
      : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center ${config.badge} rounded-full font-medium ${ratingColor}`}
    >
      <Star className={`${config.star} fill-current`} />
      <span>{averageRating.toFixed(1)}</span>
      <span className="opacity-60">({totalReviews})</span>
    </motion.div>
  );
}

import { useState } from "react";
import { motion } from "framer-motion";

export default function StarRating({ rating = 0, onRate, size = "lg", readonly = false, showValue = true }) {
  const [hovered, setHovered] = useState(0);

  const sizeClasses = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl",
    xl: "text-4xl"
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <motion.span
            key={star}
            whileHover={!readonly ? { scale: 1.2 } : {}}
            whileTap={!readonly ? { scale: 0.9 } : {}}
            onClick={() => !readonly && onRate && onRate(star)}
            onMouseEnter={() => !readonly && setHovered(star)}
            onMouseLeave={() => !readonly && setHovered(0)}
            className={`${sizeClasses[size]} transition-colors duration-150 ${
              !readonly ? "cursor-pointer" : ""
            } ${
              star <= (hovered || rating)
                ? "text-yellow-400 drop-shadow-[0_0_4px_rgba(250,204,21,0.4)]"
                : "text-gray-300 dark:text-gray-600"
            }`}
          >
            ★
          </motion.span>
        ))}
      </div>
      {showValue && rating > 0 && (
        <span className="text-sm font-semibold text-slate-600 dark:text-slate-400 ml-1">
          {typeof rating === "number" ? rating.toFixed(1) : rating}
        </span>
      )}
    </div>
  );
}

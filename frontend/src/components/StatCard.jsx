import { motion } from "framer-motion";

export default function StatCard({ title, value, hint, icon: Icon, trend, trendUp }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, boxShadow: "0 20px 40px rgba(0, 0, 0, 0.12)" }}
      className="relative glass-card rounded-2xl p-5 flex flex-col gap-2 overflow-hidden"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {title}
          </p>
          <motion.h3
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, type: "spring" }}
            className="text-3xl font-bold text-primary-600 dark:text-primary-400 mt-1 font-display"
          >
            {value}
          </motion.h3>
          {hint && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{hint}</p>
          )}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${trendUp ? "text-green-500" : "text-red-500"}`}>
              <span>{trendUp ? "↑" : "↓"}</span>
              <span>{trend}</span>
            </div>
          )}
        </div>
        {Icon && (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/30"
          >
            <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
          </motion.div>
        )}
      </div>
      {/* Decorative gradient + seedling */}
      <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full blur-2xl" style={{background: 'var(--card-accent)'}}>
        <svg className="seedling-deco sprout-anim" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
          <path d="M32 56c0-10 12-18 12-28 0-6-6-12-12-12s-12 6-12 12c0 10 12 18 12 28z" fill="rgba(255,255,255,0.08)" />
          <path d="M28 32c2-6 10-12 16-12-4 6-8 10-16 16-2-2-2-2-0-4z" fill="rgba(255,255,255,0.12)" />
        </svg>
      </div>
    </motion.div>
  );
}

import { motion } from "framer-motion";

export default function Card({
  children,
  className = "",
  hover = true,
  onClick,
  ...props
}) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={hover ? { scale: 1.02, y: -4 } : {}}
      whileTap={onClick ? { scale: 0.98 } : {}}
      className={`
        glass-card rounded-2xl p-6 shadow-lg
        ${onClick ? "cursor-pointer" : ""}
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StatCard({ title, value, hint, icon: Icon, trend, trendUp }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {title}
          </p>
          <motion.h3
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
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
          <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/30">
            <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
          </div>
        )}
      </div>
      {/* Decorative gradient */}
      <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-gradient-to-br from-primary-500/10 to-secondary-500/10 rounded-full blur-2xl" />
    </Card>
  );
}

export function RoleCard({ title, description, icon: Icon, onClick, selected }) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`
        relative cursor-pointer rounded-3xl p-8 text-center
        transition-all duration-300 overflow-hidden
        ${selected 
          ? "bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-glow" 
          : "glass-card hover:shadow-xl"
        }
      `}
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className={`
          w-20 h-20 mx-auto mb-4 rounded-2xl flex items-center justify-center
          ${selected 
            ? "bg-white/20" 
            : "bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900/50 dark:to-secondary-900/50"
          }
        `}
      >
        {Icon && (
          <Icon className={`w-10 h-10 ${selected ? "text-white" : "text-primary-600 dark:text-primary-400"}`} />
        )}
      </motion.div>
      <h3 className={`text-xl font-bold mb-2 font-display ${selected ? "" : "text-gray-800 dark:text-white"}`}>
        {title}
      </h3>
      <p className={`text-sm ${selected ? "text-white/80" : "text-gray-500 dark:text-gray-400"}`}>
        {description}
      </p>
      {selected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-4 right-4 w-6 h-6 bg-white rounded-full flex items-center justify-center"
        >
          <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
      )}
    </motion.div>
  );
}

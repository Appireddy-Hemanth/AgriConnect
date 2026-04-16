import { useState } from "react";
import { motion } from "framer-motion";

export default function Input({
  label,
  type = "text",
  value,
  onChange,
  placeholder = " ",
  icon: Icon,
  error,
  className = "",
  required = false,
  ...props
}) {
  const [focused, setFocused] = useState(false);
  const hasValue = value && value.length > 0;
  const isActive = focused || hasValue;

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 z-10">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <motion.input
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          required={required}
          initial={{ borderColor: "#e5e7eb" }}
          animate={{
            borderColor: error ? "#ef4444" : focused ? "#10b981" : "#e5e7eb"
          }}
          className={`
            w-full rounded-2xl border-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm
            transition-all duration-300 text-gray-800 dark:text-white
            focus:outline-none focus:ring-0
            ${Icon ? "pl-12 pr-4" : "px-4"}
            ${label ? "pt-6 pb-2" : "py-3"}
            ${error ? "border-red-500" : "border-gray-200 dark:border-gray-700"}
          `}
          {...props}
        />
        {label && (
          <motion.label
            initial={false}
            animate={{
              top: isActive ? "8px" : "50%",
              fontSize: isActive ? "12px" : "14px",
              color: error ? "#ef4444" : isActive ? "#10b981" : "#9ca3af"
            }}
            className={`
              absolute pointer-events-none transition-all duration-300
              ${Icon ? "left-12" : "left-4"}
              ${isActive ? "" : "-translate-y-1/2"}
            `}
          >
            {label} {required && <span className="text-red-500">*</span>}
          </motion.label>
        )}
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 text-sm text-red-500"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
}

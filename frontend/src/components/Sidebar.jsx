import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, ChevronLeft, ChevronRight, Sun, Moon } from "lucide-react";
import { useTheme } from "./ui/ThemeProvider";
import LanguageSelector from "./LanguageSelector";

export default function Sidebar({ title, items, activeLabel, icon: TitleIcon }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const handleLogout = () => {
    localStorage.removeItem("agrilink_token");
    localStorage.removeItem("agrilink_role");
    navigate("/login");
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 260 }}
      className="hidden md:flex h-fit sticky top-6 flex-col bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl shadow-xl rounded-3xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-6 border-b border-gray-200/50 dark:border-gray-700/50">
        <AnimatePresence mode="wait">
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="logo-header">
                <div className="leaf-logo neon-outline">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <path d="M3 12c0 5 7 9 9 9s9-4 9-9c0-4-3-8-7-9-1.2 3-5 6-11 9z" fill="rgba(255,255,255,0.15)" />
                    <path d="M6.5 12.2c1.7-1.5 5-3.6 8.3-4.1-1 2.6-3.5 4.6-5.6 5.6-1 .5-2.4 0-2.7-1.5z" fill="white" opacity="0.9" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-secondary-600 dark:text-secondary-400 font-medium">
                    AgriLink Pro
                  </p>
                  <h2 className="text-xl font-display font-bold text-gray-800 dark:text-white mt-1">
                    {title}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Farmer Portal</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {isCollapsed && TitleIcon && (
          <div className="flex justify-center">
            <TitleIcon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
          </div>
        )}
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 p-4 flex flex-col gap-2">
        {items.map((item) => {
          const isActive = activeLabel === item.label;
          const Icon = item.icon;

          if (item.onClick) {
            return (
              <motion.button
                key={item.label}
                onClick={item.onClick}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`relative flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition-all text-left ${
                  isActive
                    ? "bg-primary-600 text-white shadow-glow"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
                <AnimatePresence mode="wait">
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      className="whitespace-nowrap overflow-hidden flex-1"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {item.badge && !isCollapsed && (
                  <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold rounded-full bg-amber-500 text-white">
                    {item.badge}
                  </span>
                )}
                {item.badge && isCollapsed && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 text-[10px] font-bold rounded-full bg-amber-500 text-white flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 rounded-r-full shadow-glow"
                    style={{ background: 'linear-gradient(180deg, var(--neon-emerald), var(--farm-green))', boxShadow: '0 6px 28px rgba(102,209,122,0.16)' }}
                  />
                )}
              </motion.button>
            );
          }

          return (
            <NavLink key={item.label} to={item.to}>
              {({ isActive: navActive }) => (
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative flex items-center gap-3 px-4 py-3 rounded-2xl font-medium transition-all ${
                    navActive || isActive
                      ? "bg-primary-600 text-white shadow-glow"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  }`}
                >
                  {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
                  <AnimatePresence mode="wait">
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        className="whitespace-nowrap overflow-hidden"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200/50 dark:border-gray-700/50 space-y-2">
        {/* Language Selector */}
        {!isCollapsed && (
          <div className="mb-2">
            <LanguageSelector />
          </div>
        )}
        
        {/* Theme Toggle */}
        <motion.button
          onClick={toggleTheme}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {isDark ? "Light Mode" : "Dark Mode"}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Logout */}
        <motion.button
          onClick={handleLogout}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Collapse Toggle */}
        <motion.button
          onClick={() => setIsCollapsed(!isCollapsed)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </motion.button>
      </div>
    </motion.aside>
  );
}

// Mobile Bottom Navigation
export function MobileNav({ items, activeLabel }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-gray-800/90 backdrop-blur-lg border-t border-gray-200 dark:border-gray-700 flex justify-around items-center py-2 z-50 safe-area-bottom">
      {items.slice(0, 4).map((item) => {
        const isActive = activeLabel === item.label;
        const Icon = item.icon;

        return (
          <button
            key={item.label}
            onClick={item.onClick}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${
              isActive ? "text-primary-600" : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {Icon && <Icon className="w-6 h-6" />}
            <span className="text-xs font-medium">{item.label.split(" ")[0]}</span>
          </button>
        );
      })}
    </nav>
  );
}

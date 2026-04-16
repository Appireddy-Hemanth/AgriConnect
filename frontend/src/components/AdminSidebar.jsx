import { useState } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  CreditCard,
  FileText,
  AlertTriangle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  Activity,
  Settings
} from "lucide-react";

const menuItems = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "Users Management", icon: Users },
  { id: "works", label: "Works Monitoring", icon: Briefcase },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "complaints", label: "Complaints", icon: AlertTriangle },
  { id: "activity", label: "Activity Logs", icon: Activity }
];

export default function AdminSidebar({ activeTab, onTabChange }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("agrilink_token");
    localStorage.removeItem("agrilink_role");
    navigate("/login");
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 280 }}
      className="hidden md:flex h-fit sticky top-6 flex-col bg-gray-900 shadow-2xl rounded-3xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-6 border-b border-gray-700/50">
        <AnimatePresence mode="wait">
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3"
            >
              <div className="p-2 rounded-xl bg-indigo-600">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.15em] text-gray-400 font-medium">
                  AgriLink Pro
                </p>
                <h2 className="text-lg font-display font-bold text-white">
                  Admin Panel
                </h2>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {isCollapsed && (
          <div className="flex justify-center">
            <div className="p-2 rounded-xl bg-indigo-600">
              <Shield className="w-6 h-6 text-white" />
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 flex flex-col gap-1">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;

          return (
            <motion.button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              whileHover={{ scale: 1.03, x: 4 }}
              whileTap={{ scale: 0.98 }}
              className={`relative flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all text-left ${
                isActive
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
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
            </motion.button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700/50 space-y-2">
        {/* Profile Settings */}
        <NavLink to="/profile/settings">
          <motion.div
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-gray-400 hover:text-white hover:bg-gray-800 transition-all"
          >
            <Settings className="w-5 h-5" />
            <AnimatePresence mode="wait">
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  Profile Settings
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </NavLink>

        {/* Logout */}
        <motion.button
          onClick={handleLogout}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-red-400 hover:bg-red-500/10 transition-all"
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
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-gray-500 hover:text-gray-300 transition-colors"
        >
          {isCollapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <ChevronLeft className="w-5 h-5" />
          )}
        </motion.button>
      </div>
    </motion.aside>
  );
}

// Mobile Bottom Navigation for Admin
export function AdminMobileNav({ activeTab, onTabChange }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("agrilink_token");
    localStorage.removeItem("agrilink_role");
    navigate("/login");
  };

  const mobileItems = menuItems.slice(0, 4);

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-lg border-t border-gray-700 flex justify-around items-center py-2 z-50 safe-area-bottom">
      {mobileItems.map((item) => {
        const isActive = activeTab === item.id;
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${
              isActive ? "text-indigo-400" : "text-gray-500"
            }`}
          >
            <Icon className="w-6 h-6" />
            <span className="text-xs font-medium">{item.label.split(" ")[0]}</span>
          </button>
        );
      })}
      <button
        onClick={handleLogout}
        className="flex flex-col items-center gap-1 p-2 rounded-xl text-red-400"
      >
        <LogOut className="w-6 h-6" />
        <span className="text-xs font-medium">Logout</span>
      </button>
    </nav>
  );
}

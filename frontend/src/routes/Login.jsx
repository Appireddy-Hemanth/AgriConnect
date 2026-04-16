import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Lock, LogIn, Wheat, Users, Tractor, Bell, MapPin, Wallet, Sun, Moon, Shield } from "lucide-react";
import { Button, Input } from "../components/ui";
import { useTheme } from "../components/ui/ThemeProvider";
import { useToast } from "../components/ui/Toast";
import LanguageSelector from "../components/LanguageSelector";
import { useTranslation } from "../hooks/useTranslation";

const roles = [
  { value: "farmer", label: "farmer", icon: Wheat },
  { value: "labour", label: "labourTeam", icon: Users },
  { value: "machine", label: "machineOwner", icon: Tractor },
  { value: "admin", label: "admin", icon: Shield }
];

const features = [
  { icon: Bell, title: "Real-time Alerts", desc: "Instant notifications for posted and accepted work" },
  { icon: MapPin, title: "Smart Matching", desc: "Filter by location, ratings, and availability" },
  { icon: Wallet, title: "Secure Payouts", desc: "Track earnings and transaction history" }
];

export default function Login() {
  const [role, setRole] = useState("farmer");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const { t } = useTranslation();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE;
      if (!apiBase) {
        throw new Error("Frontend API base is not configured. Set VITE_API_BASE in frontend/.env.");
      }

      const response = await fetch(`${apiBase}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, role })
      });
      
      const text = await response.text();
      const data = text ? JSON.parse(text) : null;

      if (!response.ok) {
        throw new Error(data?.message || "Login failed. Please check credentials.");
      }

      if (!data) {
        throw new Error("Login failed: server returned an empty response.");
      }

      if (data?.user?.role && data.user.role !== role) {
        throw new Error("Selected role does not match this account");
      }

      localStorage.setItem("agrilink_token", data.token);
      localStorage.setItem("agrilink_role", data.user.role);
      toast.success("Welcome back!");
      navigate(`/dashboard/${data.user.role}`);
    } catch (err) {
      toast.error(err.message || "Unable to sign in right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Agriculture landscape background */}
      <div className="absolute inset-0" style={{
        backgroundImage: 'url(/farm-bg.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="absolute inset-0 bg-gradient-to-br from-green-900/70 via-green-800/60 to-amber-900/70" />
      </div>
      
      {/* Field pattern overlay */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 50px, rgba(255,255,255,0.1) 50px, rgba(255,255,255,0.1) 51px)`
        }} />
      </div>
      
      {/* Animated Background Orbs - More Dynamic */}
      <motion.div
        animate={{ rotate: 360, scale: [1, 1.15, 1] }}
        transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
        className="absolute -top-40 -right-40 w-[500px] h-[500px] bg-yellow-400/25 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ rotate: -360, scale: [1, 1.25, 1] }}
        transition={{ duration: 55, repeat: Infinity, ease: "linear" }}
        className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-green-400/25 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.25, 0.45, 0.25] }}
        transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-lime-300/15 rounded-full blur-3xl"
      />
      
      {/* Crop elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ y: [0, -25, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 left-10 text-7xl opacity-25 drop-shadow-lg"
        >🌾</motion.div>
        <motion.div 
          animate={{ y: [0, -18, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute top-40 right-20 text-6xl opacity-25 drop-shadow-lg"
        >🌾</motion.div>
        <motion.div 
          animate={{ y: [0, -15, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
          className="absolute bottom-32 left-1/4 text-5xl opacity-20 drop-shadow-lg"
        >🌱</motion.div>
        <motion.div 
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-20 right-1/3 text-6xl opacity-25 drop-shadow-lg"
        >🌾</motion.div>
        <motion.div 
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
          className="absolute top-1/3 left-1/4 text-5xl opacity-20 drop-shadow-lg"
        >🌿</motion.div>
      </div>

      {/* Theme Toggle & Language Selector */}
      <div className="absolute top-6 right-6 flex items-center gap-3 z-[100]">
        <LanguageSelector />
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleTheme}
          className="p-3 rounded-2xl bg-white/20 backdrop-blur-lg text-white hover:bg-white/30 transition-colors"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </motion.button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid gap-8 lg:grid-cols-2">
          
          {/* Left Side - Branding */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col justify-center text-white"
          >
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-sm uppercase tracking-[0.3em] text-white/80 mb-2 flex items-center gap-2"
            >
              <span>🌾</span> Smart Workforce + Machinery
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-5xl lg:text-6xl font-display font-bold mb-4 text-white drop-shadow-lg"
            >
              🌾 AgriLink Pro
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-lg text-white/80 mb-8 max-w-md"
            >
              One platform connecting farmers, labour teams, and machine owners. Get matched, get work, get paid.
            </motion.p>

            {/* Feature Cards */}
            <div className="grid gap-4">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white/15 backdrop-blur-lg border border-white/20 hover:bg-white/20 transition-all"
                >
                  <div className="p-3 rounded-xl bg-white/25 shadow-lg">
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{feature.title}</h3>
                    <p className="text-sm text-white/70">{feature.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Side - Login Form */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <form
              onSubmit={handleSubmit}
              className="glass-panel rounded-3xl shadow-2xl p-8 lg:p-10 border-2 border-green-200/30 dark:border-green-700/30"
            >
              <div className="mb-8">
                <p className="text-sm uppercase tracking-[0.2em] text-green-700 dark:text-green-400 font-medium flex items-center gap-2">
                  <span>🌿</span> {t('welcomeBack')}
                </p>
                <h2 className="text-3xl font-display font-bold text-gray-800 dark:text-white mt-1">
                  {t('signIn')}
                </h2>
              </div>

              {/* Role Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-3">
                  {t('selectRole')}
                </label>
                <div className="relative">
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full appearance-none px-4 py-3.5 pl-12 rounded-xl border-2 border-green-200 dark:border-green-700 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-400 transition-all cursor-pointer font-medium shadow-sm"
                  >
                    {roles.map((r) => (
                      <option key={r.value} value={r.value}>
                        {t(r.label)}
                      </option>
                    ))}
                  </select>
                  {/* Selected Role Icon */}
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-green-600 dark:text-green-400">
                    {(() => {
                      const SelectedIcon = roles.find(r => r.value === role)?.icon || Wheat;
                      return <SelectedIcon className="w-5 h-5" />;
                    })()}
                  </div>
                  {/* Dropdown Arrow */}
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Form Fields */}
              <div className="space-y-4 mb-6">
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <User className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    placeholder={t('username')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoComplete="off"
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-green-200 dark:border-green-700 bg-white dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-400 transition-all shadow-sm"
                  />
                </div>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type="password"
                    placeholder={t('password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="off"
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-green-200 dark:border-green-700 bg-white dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-400 transition-all shadow-sm"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                loading={loading}
                icon={LogIn}
                className="w-full mb-6"
                size="lg"
              >
                {t('signIn')}
              </Button>

              {/* Register Links */}
              <div className="text-center">
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  {t('dontHaveAccount')}
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 text-green-600 dark:text-green-400 font-semibold hover:underline hover:text-green-700 dark:hover:text-green-300 transition-colors"
                >
                  {t('createProfile')}
                  <span className="text-lg">→</span>
                </Link>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

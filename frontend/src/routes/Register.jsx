import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Wheat, Users, Tractor, ArrowRight, ArrowLeft, Sun, Moon } from "lucide-react";
import { RoleCard } from "../components/ui/Card";
import { Button } from "../components/ui";
import { useTheme } from "../components/ui/ThemeProvider";
import LanguageSelector from "../components/LanguageSelector";
import { useTranslation } from "../hooks/useTranslation";

const roles = [
  {
    id: "farmer",
    title: "farmer",
    icon: Wheat,
    description: "farmerDesc"
  },
  {
    id: "labour",
    title: "labourTeam",
    icon: Users,
    description: "labourDesc"
  },
  {
    id: "machine",
    title: "machineOwner",
    icon: Tractor,
    description: "machineDesc"
  }
];

export default function Register() {
  const [selectedRole, setSelectedRole] = useState(null);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation();

  const handleContinue = () => {
    if (selectedRole) {
      navigate(`/register/${selectedRole}`);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Enhanced Agriculture Hero Background */}
      <div className="absolute inset-0">
        {/* Base gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-700 via-amber-600 to-orange-500 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />
        
        {/* Overlay gradient for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-green-900/30 via-transparent to-yellow-600/20" />
      </div>
      
      {/* Farm Pattern Overlay */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 50px, rgba(255,255,255,0.1) 50px, rgba(255,255,255,0.1) 51px)`
        }} />
      </div>
      
      {/* Animated Background Shapes */}
      <motion.div
        animate={{ scale: [1, 1.25, 1], rotate: 180 }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-20 right-20 w-[400px] h-[400px] bg-white/15 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.35, 1], rotate: -180 }}
        transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-20 left-20 w-[400px] h-[400px] bg-yellow-400/25 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.45, 0.2] }}
        transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-lime-300/15 rounded-full blur-3xl"
      />
      
      {/* Floating Farm Icons */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ y: [0, -20, 0], rotate: [0, 5, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 left-16 text-6xl opacity-25 drop-shadow-lg"
        >🌾</motion.div>
        <motion.div 
          animate={{ y: [0, -15, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
          className="absolute top-40 right-24 text-5xl opacity-25 drop-shadow-lg"
        >🚜</motion.div>
        <motion.div 
          animate={{ rotate: [-5, 5, -5] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-32 left-1/4 text-5xl opacity-25 drop-shadow-lg"
        >🌱</motion.div>
        <motion.div 
          animate={{ y: [0, -12, 0], x: [0, 8, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
          className="absolute bottom-24 right-1/3 text-6xl opacity-25 drop-shadow-lg"
        >🌻</motion.div>
        <motion.div 
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
          className="absolute top-1/3 left-1/3 text-4xl opacity-20 drop-shadow-lg"
        >🌽</motion.div>
        <motion.div 
          animate={{ rotate: [0, 8, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute top-2/3 right-1/4 text-5xl opacity-20 drop-shadow-lg"
        >🥕</motion.div>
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

      {/* Back to Login */}
      <Link
        to="/login"
        className="absolute top-6 left-6 flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/20 backdrop-blur-lg text-white hover:bg-white/30 transition-colors z-10"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm font-medium">{t('back')} {t('login')}</span>
      </Link>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-4xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center text-white mb-12"
          >
            <p className="text-sm uppercase tracking-[0.3em] text-white/70 mb-2">
              {t('createProfile')}
            </p>
            <h1 className="text-4xl lg:text-5xl font-display font-bold mb-4">
              {t('whoAreYou')}
            </h1>
            <p className="text-lg text-white/80 max-w-md mx-auto">
              {t('selectRoleToStart')}
            </p>
          </motion.div>

          {/* Role Cards */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10"
          >
            {roles.map((role, index) => (
              <motion.div
                key={role.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
              >
                <RoleCard
                  title={t(role.title)}
                  description={t(role.description)}
                  icon={role.icon}
                  selected={selectedRole === role.id}
                  onClick={() => setSelectedRole(role.id)}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Continue Button */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-center"
          >
            <Button
              onClick={handleContinue}
              disabled={!selectedRole}
              icon={ArrowRight}
              iconPosition="right"
              size="lg"
              className={`px-12 ${!selectedRole ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {t('continue')}
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}




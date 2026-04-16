import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./routes/Login.jsx";
import Register from "./routes/Register.jsx";
import RegisterFarmer from "./routes/RegisterFarmer.jsx";
import RegisterLabour from "./routes/RegisterLabour.jsx";
import RegisterMachine from "./routes/RegisterMachine.jsx";
import FarmerDashboard from "./routes/FarmerDashboard.jsx";
import LabourDashboard from "./routes/LabourDashboard.jsx";
import MachineDashboard from "./routes/MachineDashboard.jsx";
import AdminDashboard from "./routes/AdminDashboard.jsx";
import ProfileSettings from "./routes/ProfileSettings.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { LanguageProvider } from "./contexts/LanguageContext.jsx";

const routeMap = {
  farmer: <FarmerDashboard />,
  labour: <LabourDashboard />,
  machine: <MachineDashboard />,
  admin: <AdminDashboard />,
};

export default function App() {
  return (
    <LanguageProvider>
      <div className="app-shell bg-gradient-to-b from-green-50 via-amber-50 to-orange-50 dark:bg-gradient-to-br dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 min-h-screen transition-colors duration-300 relative overflow-hidden">
        {/* Crop and field elements */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-[0.10] dark:opacity-[0.05]">
          <div className="absolute top-10 left-10 text-5xl animate-float">🌾</div>
          <div className="absolute top-20 right-20 text-4xl animate-sway">🌱</div>
          <div className="absolute top-32 left-1/3 text-5xl animate-float" style={{animationDelay: '0.8s'}}>🌾</div>
          <div className="absolute bottom-20 left-1/4 text-4xl animate-float" style={{animationDelay: '1s'}}>🌿</div>
          <div className="absolute bottom-32 right-1/3 text-5xl animate-sway" style={{animationDelay: '2s'}}>🌾</div>
          <div className="absolute top-1/2 right-10 text-4xl animate-float" style={{animationDelay: '0.5s'}}>🌱</div>
          <div className="absolute bottom-20 left-10 text-3xl animate-sway" style={{animationDelay: '1.5s'}}>🌾</div>
        </div>
        
        {/* Field pattern */}
        <div className="fixed inset-0 pointer-events-none opacity-[0.04] dark:opacity-[0.02]">
          <div className="absolute inset-0" style={{
            backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 60px, rgba(85, 139, 47, 0.15) 60px, rgba(85, 139, 47, 0.15) 61px)`
          }} />
        </div>
        
        <Routes>
        {/* Default Redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/farmer" element={<RegisterFarmer />} />
        <Route path="/register/labour" element={<RegisterLabour />} />
        <Route path="/register/machine" element={<RegisterMachine />} />

        {/* Protected Dashboard Route */}
        <Route
          path="/dashboard/:role"
          element={
            <ProtectedRoute>
              {(params) => {
                const role = params?.role;
                return routeMap[role] || <Navigate to="/login" replace />;
              }}
            </ProtectedRoute>
          }
        />

        {/* Profile Settings Route */}
        <Route
          path="/profile/settings"
          element={
            <ProtectedRoute>
              <ProfileSettings />
            </ProtectedRoute>
          }
        />

        {/* 404 Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
    </LanguageProvider>
  );
}


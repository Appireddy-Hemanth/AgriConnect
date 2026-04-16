import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  Settings, 
  ArrowLeft, 
  CheckCircle, 
  AlertCircle,
  Save,
  Loader,
  LayoutDashboard,
  Sprout,
  Users,
  Tractor
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import AdminSidebar from "../components/AdminSidebar";
import ProfileHeader from "../components/profile/ProfileHeader";
import ProfileForm from "../components/profile/ProfileForm";
import ChangePassword from "../components/profile/ChangePassword";
import AvatarUpload from "../components/profile/AvatarUpload";
import { useToast } from "../components/ui/Toast";
import Modal from "../components/ui/Modal";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  exit: { opacity: 0, y: -20 }
};

const roleConfig = {
  farmer: { title: "Farmer Panel", icon: Sprout },
  labour: { title: "Labour Panel", icon: Users },
  machine: { title: "Machine Panel", icon: Tractor }
};

export default function ProfileSettings() {
  const navigate = useNavigate();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showAvatarUpload, setShowAvatarUpload] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(null);

  const [isPasswordChanging, setIsPasswordChanging] = useState(false);

  const token = localStorage.getItem("agrilink_token");
  const role = profile?.role || localStorage.getItem("agrilink_role");
  const isAdmin = role === "admin";

  // Sidebar items for non-admin users
  const sidebarItems = [
    { label: "Dashboard", icon: LayoutDashboard, to: `/dashboard/${role}` },
    { label: "Profile Settings", icon: Settings, to: "/profile/settings" }
  ];

  const config = roleConfig[role] || { title: "Dashboard", icon: LayoutDashboard };

  // Fetch profile data
  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE}/api/profile`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Failed to fetch profile");
      }

      const data = await response.json();
      setProfile(data.profile);
    } catch (err) {
      console.error("Profile fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleEdit = () => {
    setIsEditing(!isEditing);
  };

  const handleSaveProfile = async (formData) => {
    setPendingChanges(formData);
    setShowConfirmModal(true);
  };

  const confirmSave = async () => {
    try {
      setIsSaving(true);
      setShowConfirmModal(false);

      const response = await fetch(`${API_BASE}/api/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(pendingChanges)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update profile");
      }

      setProfile(data.profile);
      setIsEditing(false);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
      setPendingChanges(null);
    }
  };

  const handleImageChange = async (imageData) => {
    try {
      setIsSaving(true);

      const response = await fetch(`${API_BASE}/api/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ profile_image: imageData })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update profile image");
      }

      setProfile(data.profile);
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error(err.message || "Failed to update profile image");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (passwordData) => {
    setIsPasswordChanging(true);
    try {
      const response = await fetch(`${API_BASE}/api/profile/password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(passwordData)
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Failed to change password");
        throw new Error(data.message);
      }

      toast.success("Password changed successfully!");
    } catch (err) {
      throw err;
    } finally {
      setIsPasswordChanging(false);
    }
  };

  const handleGoBack = () => {
    navigate(`/dashboard/${role}`);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            {isAdmin ? (
              <AdminSidebar activeTab="profile" onTabChange={() => {}} />
            ) : (
              <Sidebar 
                title={config.title} 
                items={sidebarItems} 
                activeLabel="Profile Settings"
                icon={config.icon}
              />
            )}
            <main className="flex-1 flex items-center justify-center min-h-[calc(100vh-8rem)]">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-4"
              >
                <Loader className="w-12 h-12 text-primary-500 animate-spin" />
                <p className="text-gray-500 dark:text-gray-400">Loading profile...</p>
              </motion.div>
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          {isAdmin ? (
            <AdminSidebar activeTab="profile" onTabChange={() => {}} />
          ) : (
            <Sidebar 
              title={config.title} 
              items={sidebarItems} 
              activeLabel="Profile Settings"
              icon={config.icon}
            />
          )}

          <motion.main
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-[calc(100vh-8rem)]"
          >
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleGoBack}
            className="p-2 rounded-xl bg-white dark:bg-gray-800 shadow-md hover:shadow-lg transition-shadow"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </motion.button>
          
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
              <Settings className="w-7 h-7 text-primary-500" />
              Profile Settings
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              {isAdmin ? "View your profile information" : "Manage your profile and preferences"}
            </p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Profile Header Card */}
          <ProfileHeader
            profile={profile}
            isEditing={isEditing}
            onToggleEdit={handleToggleEdit}
            onImageClick={() => !isAdmin && setShowAvatarUpload(true)}
            canEdit={!isAdmin}
          />

          {/* Admin Read-Only Notice */}
          {isAdmin && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 p-4 bg-purple-100 dark:bg-purple-900/30 rounded-2xl border border-purple-200 dark:border-purple-800"
            >
              <AlertCircle className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <p className="text-purple-700 dark:text-purple-300 text-sm">
                Admin profiles are read-only. Contact system administrator for any changes.
              </p>
            </motion.div>
          )}

          {/* Profile Form (Editable for non-admin) */}
          {!isAdmin && (
            <ProfileForm
              profile={profile}
              isEditing={isEditing}
              onSave={handleSaveProfile}
              isLoading={isSaving}
              role={role}
            />
          )}

          {/* Admin Profile View */}
          {isAdmin && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-6"
            >
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
                Profile Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Full Name</p>
                  <p className="font-medium text-gray-800 dark:text-white">
                    {profile?.full_name || "Not set"}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Username</p>
                  <p className="font-medium text-gray-800 dark:text-white">
                    @{profile?.username}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Role</p>
                  <p className="font-medium text-gray-800 dark:text-white capitalize">
                    {profile?.role}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Member Since</p>
                  <p className="font-medium text-gray-800 dark:text-white">
                    {profile?.created_at 
                      ? new Date(profile.created_at).toLocaleDateString()
                      : "Unknown"}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Change Password Section (Not for Admin) */}
          {!isAdmin && (
            <ChangePassword
              onSubmit={handleChangePassword}
              isLoading={isPasswordChanging}
            />
          )}

          {/* Account Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-6"
          >
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
              Account Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <p className="text-sm text-gray-500 dark:text-gray-400">Account ID</p>
                <p className="font-mono text-gray-800 dark:text-white">
                  #{profile?.id?.toString().padStart(6, "0")}
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <p className="text-sm text-gray-500 dark:text-gray-400">Account Type</p>
                <p className="font-medium text-gray-800 dark:text-white capitalize">
                  {profile?.role}
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <p className="text-sm text-gray-500 dark:text-gray-400">Status</p>
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-sm rounded-lg">
                  <CheckCircle className="w-4 h-4" />
                  Active
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.main>
        </div>
      </div>

      {/* Avatar Upload Modal */}
      <AvatarUpload
        currentImage={profile?.profile_image}
        onImageChange={handleImageChange}
        isOpen={showAvatarUpload}
        onClose={() => setShowAvatarUpload(false)}
        userName={profile?.full_name || profile?.team_leader_name || "U"}
      />

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmModal && (
          <Modal
            isOpen={showConfirmModal}
            onClose={() => setShowConfirmModal(false)}
            title="Confirm Changes"
          >
            <div className="space-y-4">
              <p className="text-gray-600 dark:text-gray-400">
                Are you sure you want to save these changes to your profile?
              </p>
              <div className="flex gap-3 justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl font-medium"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={confirmSave}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl font-medium"
                >
                  <Save className="w-4 h-4" />
                  Confirm
                </motion.button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

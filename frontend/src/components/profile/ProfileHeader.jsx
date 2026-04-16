import { motion } from "framer-motion";
import { Camera, MapPin, Edit2, X, Sprout, Users, Tractor, Shield } from "lucide-react";

const roleConfig = {
  farmer: {
    icon: Sprout,
    label: "Farmer",
    color: "bg-green-500",
    gradient: "from-green-400 to-emerald-600"
  },
  labour: {
    icon: Users,
    label: "Labour Team",
    color: "bg-blue-500",
    gradient: "from-blue-400 to-indigo-600"
  },
  machine: {
    icon: Tractor,
    label: "Machine Owner",
    color: "bg-orange-500",
    gradient: "from-orange-400 to-red-600"
  },
  admin: {
    icon: Shield,
    label: "Administrator",
    color: "bg-purple-500",
    gradient: "from-purple-400 to-pink-600"
  }
};

export default function ProfileHeader({ 
  profile, 
  isEditing, 
  onToggleEdit, 
  onImageClick,
  canEdit = true 
}) {
  const role = profile?.role || "farmer";
  const config = roleConfig[role];
  const RoleIcon = config.icon;
  
  const displayName = profile?.full_name || profile?.team_leader_name || profile?.team_name || "User";
  const location = [profile?.village, profile?.mandal, profile?.district]
    .filter(Boolean)
    .join(", ") || "Location not set";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl overflow-hidden"
    >
      {/* Gradient Header Background */}
      <div className={`h-24 bg-gradient-to-r ${config.gradient}`} />
      
      {/* Profile Content */}
      <div className="px-6 pb-6">
        {/* Avatar Section */}
        <div className="relative -mt-12 mb-4 flex justify-between items-end">
          <div className="relative">
            <motion.div
              whileHover={{ scale: canEdit ? 1.05 : 1 }}
              className={`relative w-24 h-24 rounded-full border-4 border-white dark:border-gray-800 shadow-xl overflow-hidden bg-gradient-to-br ${config.gradient} flex items-center justify-center ${canEdit ? 'cursor-pointer' : ''}`}
              onClick={() => canEdit && onImageClick?.()}
            >
              {profile?.profile_image ? (
                <img 
                  src={profile.profile_image} 
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-white">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
              
              {/* Camera overlay on hover */}
              {canEdit && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center"
                >
                  <Camera className="w-6 h-6 text-white" />
                </motion.div>
              )}
            </motion.div>
            
            {/* Online indicator */}
            <div className="absolute bottom-1 right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white dark:border-gray-800" />
          </div>
          
          {/* Edit Toggle Button */}
          {canEdit && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onToggleEdit}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all ${
                isEditing
                  ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
                  : "bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400"
              }`}
            >
              {isEditing ? (
                <>
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </>
              ) : (
                <>
                  <Edit2 className="w-4 h-4" />
                  <span>Edit Profile</span>
                </>
              )}
            </motion.button>
          )}
        </div>
        
        {/* User Info */}
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
            {displayName}
          </h2>
          
          {/* Role Badge */}
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${config.color} text-white`}>
              <RoleIcon className="w-4 h-4" />
              {config.label}
            </span>
            
            {profile?.team_size && (
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                {profile.team_size} Members
              </span>
            )}
            
            {profile?.availability_status && (
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                profile.availability_status === "Available" 
                  ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"
                  : "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400"
              }`}>
                {profile.availability_status}
              </span>
            )}
          </div>
          
          {/* Location */}
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">{location}</span>
          </div>
          
          {/* Username (non-editable) */}
          <p className="text-sm text-gray-400 dark:text-gray-500">
            @{profile?.username || profile?.team_name}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

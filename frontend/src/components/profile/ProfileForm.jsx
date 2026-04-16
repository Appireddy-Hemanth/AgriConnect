import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Save, 
  AlertCircle, 
  User, 
  Phone, 
  MapPin, 
  Users, 
  Tractor,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight
} from "lucide-react";
import Input from "../ui/Input";

const formVariants = {
  hidden: { opacity: 0, height: 0 },
  visible: { 
    opacity: 1, 
    height: "auto",
    transition: { duration: 0.3, ease: "easeOut" }
  },
  exit: { 
    opacity: 0, 
    height: 0,
    transition: { duration: 0.2, ease: "easeIn" }
  }
};

export default function ProfileForm({
  profile,
  isEditing,
  onSave,
  isLoading,
  role
}) {
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [hasChanges, setHasChanges] = useState(false);
  const [teamMembers, setTeamMembers] = useState([]);
  const [machines, setMachines] = useState([]);

  // Initialize form data when profile changes
  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        team_leader_name: profile.team_leader_name || "",
        phone: profile.phone || "",
        village: profile.village || "",
        mandal: profile.mandal || "",
        district: profile.district || "",
        team_size: profile.team_size || "",
        machine_type: profile.machine_type || "",
        machine_capacity: profile.machine_capacity || "",
        availability_status: profile.availability_status || "Available",
        age: profile.profile?.age || "",
        preferred_work_type: profile.profile?.preferred_work_type || ""
      });
      setTeamMembers(profile.profile?.teamMembers || []);
      setMachines(profile.profile?.machines || []);
      setHasChanges(false);
    }
  }, [profile]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
    
    // Clear error when user types
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (role === "farmer") {
      if (!formData.full_name?.trim()) {
        newErrors.full_name = "Full name is required";
      }
      if (formData.age && (formData.age < 18 || formData.age > 100)) {
        newErrors.age = "Age must be between 18 and 100";
      }
    }
    
    if (role === "labour") {
      if (!formData.team_leader_name?.trim()) {
        newErrors.team_leader_name = "Team leader name is required";
      }
      if (formData.team_size && (formData.team_size < 3 || formData.team_size > 15)) {
        newErrors.team_size = "Team size must be between 3 and 15";
      }
    }
    
    if (role === "machine") {
      if (!formData.full_name?.trim()) {
        newErrors.full_name = "Owner name is required";
      }
    }
    
    if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = "Phone must be 10 digits";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    const updateData = { ...formData };
    
    // Add profile-specific data
    if (role === "farmer") {
      updateData.profile = {
        age: formData.age,
        preferred_work_type: formData.preferred_work_type
      };
    }
    
    if (role === "labour") {
      updateData.profile = { teamMembers };
    }
    
    if (role === "machine") {
      updateData.profile = { machines };
    }
    
    onSave(updateData);
  };

  // Team member management for labour
  const addTeamMember = () => {
    setTeamMembers(prev => [...prev, { name: "", phone: "", skill: "" }]);
    setHasChanges(true);
  };

  const updateTeamMember = (index, field, value) => {
    setTeamMembers(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    setHasChanges(true);
  };

  const removeTeamMember = (index) => {
    setTeamMembers(prev => prev.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  // Machine management for machine owners
  const addMachine = () => {
    setMachines(prev => [...prev, { type: "", capacity: "", available: true }]);
    setHasChanges(true);
  };

  const updateMachine = (index, field, value) => {
    setMachines(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    setHasChanges(true);
  };

  const removeMachine = (index) => {
    setMachines(prev => prev.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  const toggleMachineAvailability = (index) => {
    setMachines(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], available: !updated[index].available };
      return updated;
    });
    setHasChanges(true);
  };

  // Render fields based on role
  const renderFarmerFields = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Full Name *
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={formData.full_name || ""}
              onChange={(e) => handleChange("full_name", e.target.value)}
              className={`w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-700 border-2 ${
                errors.full_name ? "border-red-500" : "border-gray-200 dark:border-gray-600"
              } rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white`}
              placeholder="Enter your full name"
            />
          </div>
          {errors.full_name && (
            <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {errors.full_name}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Age
          </label>
          <input
            type="number"
            value={formData.age || ""}
            onChange={(e) => handleChange("age", e.target.value)}
            className={`w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 ${
              errors.age ? "border-red-500" : "border-gray-200 dark:border-gray-600"
            } rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white`}
            placeholder="Your age"
            min="18"
            max="100"
          />
          {errors.age && (
            <p className="text-sm text-red-500">{errors.age}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Preferred Work Type
        </label>
        <select
          value={formData.preferred_work_type || ""}
          onChange={(e) => handleChange("preferred_work_type", e.target.value)}
          className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white"
        >
          <option value="">Select preferred work type</option>
          <option value="Plowing">Plowing</option>
          <option value="Sowing">Sowing</option>
          <option value="Harvesting">Harvesting</option>
          <option value="Irrigation">Irrigation</option>
          <option value="All">All Types</option>
        </select>
      </div>
    </div>
  );

  const renderLabourFields = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Team Leader Name *
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={formData.team_leader_name || ""}
              onChange={(e) => handleChange("team_leader_name", e.target.value)}
              className={`w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-700 border-2 ${
                errors.team_leader_name ? "border-red-500" : "border-gray-200 dark:border-gray-600"
              } rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white`}
              placeholder="Team leader name"
            />
          </div>
          {errors.team_leader_name && (
            <p className="text-sm text-red-500">{errors.team_leader_name}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Team Size (3-15)
          </label>
          <div className="relative">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="number"
              value={formData.team_size || ""}
              onChange={(e) => handleChange("team_size", e.target.value)}
              className={`w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-700 border-2 ${
                errors.team_size ? "border-red-500" : "border-gray-200 dark:border-gray-600"
              } rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white`}
              placeholder="Number of workers"
              min="3"
              max="15"
            />
          </div>
          {errors.team_size && (
            <p className="text-sm text-red-500">{errors.team_size}</p>
          )}
        </div>
      </div>

      {/* Team Members Management */}
      <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-gray-800 dark:text-white">Team Members</h4>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={addTeamMember}
            className="flex items-center gap-1 px-3 py-1.5 bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 rounded-lg text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Member
          </motion.button>
        </div>

        <AnimatePresence>
          {teamMembers.map((member, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -100 }}
              className="flex gap-3 items-start p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl"
            >
              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => updateTeamMember(index, "name", e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-white"
                  placeholder="Worker name"
                />
                <input
                  type="text"
                  value={member.phone || ""}
                  onChange={(e) => updateTeamMember(index, "phone", e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-white"
                  placeholder="Phone (optional)"
                />
                <input
                  type="text"
                  value={member.skill || ""}
                  onChange={(e) => updateTeamMember(index, "skill", e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-white"
                  placeholder="Skill (optional)"
                />
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => removeTeamMember(index)}
                className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
            </motion.div>
          ))}
        </AnimatePresence>

        {teamMembers.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            No team members added yet
          </p>
        )}
      </div>
    </div>
  );

  const renderMachineFields = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Owner Name *
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={formData.full_name || ""}
              onChange={(e) => handleChange("full_name", e.target.value)}
              className={`w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-700 border-2 ${
                errors.full_name ? "border-red-500" : "border-gray-200 dark:border-gray-600"
              } rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white`}
              placeholder="Owner name"
            />
          </div>
          {errors.full_name && (
            <p className="text-sm text-red-500">{errors.full_name}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Availability Status
          </label>
          <select
            value={formData.availability_status || "Available"}
            onChange={(e) => handleChange("availability_status", e.target.value)}
            className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white"
          >
            <option value="Available">Available</option>
            <option value="Busy">Busy</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>
      </div>

      {/* Machines Management */}
      <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-gray-800 dark:text-white">My Machines</h4>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={addMachine}
            className="flex items-center gap-1 px-3 py-1.5 bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 rounded-lg text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Machine
          </motion.button>
        </div>

        <AnimatePresence>
          {machines.map((machine, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -100 }}
              className="flex gap-3 items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl"
            >
              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
                <select
                  value={machine.type}
                  onChange={(e) => updateMachine(index, "type", e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-white"
                >
                  <option value="">Select type</option>
                  <option value="Tractor">Tractor</option>
                  <option value="Harvester">Harvester</option>
                  <option value="Sprayer">Sprayer</option>
                  <option value="Planter">Planter</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="text"
                  value={machine.capacity || ""}
                  onChange={(e) => updateMachine(index, "capacity", e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-white"
                  placeholder="Capacity (e.g., 50 HP)"
                />
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => toggleMachineAvailability(index)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                      machine.available
                        ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"
                        : "bg-gray-100 dark:bg-gray-600 text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {machine.available ? (
                      <ToggleRight className="w-5 h-5" />
                    ) : (
                      <ToggleLeft className="w-5 h-5" />
                    )}
                    {machine.available ? "ON" : "OFF"}
                  </motion.button>
                </div>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => removeMachine(index)}
                className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
            </motion.div>
          ))}
        </AnimatePresence>

        {machines.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            No machines added yet
          </p>
        )}
      </div>
    </div>
  );

  const renderCommonFields = () => (
    <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
      <h4 className="font-semibold text-gray-800 dark:text-white flex items-center gap-2">
        <MapPin className="w-5 h-5 text-primary-500" />
        Location Details
      </h4>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Phone Number
        </label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="tel"
            value={formData.phone || ""}
            onChange={(e) => handleChange("phone", e.target.value)}
            className={`w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-700 border-2 ${
              errors.phone ? "border-red-500" : "border-gray-200 dark:border-gray-600"
            } rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white`}
            placeholder="10-digit mobile number"
          />
        </div>
        {errors.phone && (
          <p className="text-sm text-red-500">{errors.phone}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Village
          </label>
          <input
            type="text"
            value={formData.village || ""}
            onChange={(e) => handleChange("village", e.target.value)}
            className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white"
            placeholder="Your village"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Mandal
          </label>
          <input
            type="text"
            value={formData.mandal || ""}
            onChange={(e) => handleChange("mandal", e.target.value)}
            className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white"
            placeholder="Your mandal"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            District
          </label>
          <input
            type="text"
            value={formData.district || ""}
            onChange={(e) => handleChange("district", e.target.value)}
            className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:ring-0 transition-colors text-gray-800 dark:text-white"
            placeholder="Your district"
          />
        </div>
      </div>
    </div>
  );

  return (
    <AnimatePresence mode="wait">
      {isEditing && (
        <motion.form
          variants={formVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onSubmit={handleSubmit}
          className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-6 overflow-hidden"
        >
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-6">
            Edit Profile Information
          </h3>

          {/* Role-specific fields */}
          {role === "farmer" && renderFarmerFields()}
          {role === "labour" && renderLabourFields()}
          {role === "machine" && renderMachineFields()}

          {/* Common location fields */}
          {renderCommonFields()}

          {/* Non-editable fields info */}
          <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-xl">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              <strong>Note:</strong> Username and Role cannot be changed. Contact support if you need to update these fields.
            </p>
          </div>

          {/* Save Button */}
          <div className="mt-6 flex justify-end gap-3">
            <motion.button
              type="submit"
              disabled={isLoading || !hasChanges}
              whileHover={{ scale: hasChanges ? 1.02 : 1 }}
              whileTap={{ scale: hasChanges ? 0.98 : 1 }}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
                hasChanges
                  ? "bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-500/30"
                  : "bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Save Changes</span>
                </>
              )}
            </motion.button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

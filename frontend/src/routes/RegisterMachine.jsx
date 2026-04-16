import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Tractor, User, Phone, MapPin, Lock, ArrowLeft, Settings, Gauge } from "lucide-react";
import { Button } from "../components/ui";
import { useToast } from "../components/ui/Toast";

export default function RegisterMachine() {
  const [form, setForm] = useState({
    ownerName: "",
    mobile: "",
    village: "",
    mandal: "",
    district: "",
    machineType: "Tractor",
    machineCapacity: "",
    availabilityStatus: "Available",
    username: "",
    password: "",
    confirmPassword: "",
    latitude: null,
    longitude: null
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    toast.info("Getting your location...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm({
          ...form,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
        toast.success("Location captured successfully!");
      },
      () => {
        toast.error("Unable to retrieve your location");
      }
    );
  };
  const isValidPhone = (value) => /^[0-9]{10}$/.test(value);
  const isValidCapacity = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number >= 1;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isValidPhone(form.mobile)) {
      toast.error("Enter a valid 10-digit mobile number.");
      return;
    }

    if (!isValidCapacity(form.machineCapacity)) {
      toast.error("Machine capacity must be at least 1.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...payload } = form;
      const response = await fetch(`${import.meta.env.VITE_API_BASE}/api/auth/register/machine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Registration failed");
      }

      localStorage.setItem("agrilink_token", data.token);
      localStorage.setItem("agrilink_role", data.user.role);
      toast.success("Account created successfully!");
      navigate(`/dashboard/${data.user.role}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 dark:text-white";
  const selectClass = "w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all appearance-none dark:text-white";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-primary-500 via-primary-400 to-secondary-400 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="w-full max-w-4xl">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-white hover:text-white/80 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Login
        </Link>
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="glass-card p-8"
        >

          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <Tractor className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 font-medium">Machine Owner Registration</p>
              <h1 className="text-2xl font-display text-primary-600 dark:text-primary-400">Register machinery profile</h1>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="Owner name" value={form.ownerName} onChange={update("ownerName")} required />
            </div>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input type="tel" pattern="[0-9]{10}" inputMode="numeric" className={inputClass} placeholder="Mobile (10 digits)" value={form.mobile} onChange={update("mobile")} required />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="Village" value={form.village} onChange={update("village")} required />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="Mandal" value={form.mandal} onChange={update("mandal")} required />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="District" value={form.district} onChange={update("district")} required />
            </div>
            <div className="md:col-span-2">
              <Button
                type="button"
                onClick={getCurrentLocation}
                variant="outline"
                className="w-full"
                icon={MapPin}
              >
                {form.latitude ? "Location Captured ✓" : "Get My Location"}
              </Button>
            </div>
            <div className="relative">
              <Tractor className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <select className={selectClass} value={form.machineType} onChange={update("machineType")}>
                <option>Tractor</option>
                <option>Harvester</option>
                <option>Drone</option>
                <option>JCB</option>
              </select>
            </div>
            <div className="relative">
              <Gauge className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input type="number" min="1" className={inputClass} placeholder="Machine capacity (HP/acres)" value={form.machineCapacity} onChange={update("machineCapacity")} required />
            </div>
            <div className="relative">
              <Settings className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <select className={selectClass} value={form.availabilityStatus} onChange={update("availabilityStatus")}>
                <option>Available</option>
                <option>Busy</option>
                <option>Maintenance</option>
              </select>
            </div>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="Username" value={form.username} onChange={update("username")} required />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input type="password" className={inputClass} placeholder="Password" value={form.password} onChange={update("password")} required />
            </div>
            <div className="relative md:col-span-2">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input type="password" className={inputClass} placeholder="Confirm password" value={form.confirmPassword} onChange={update("confirmPassword")} required />
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full mt-6">
            Create machine owner account
          </Button>

          <p className="text-sm text-slate-600 dark:text-slate-400 text-center mt-6">
            Already registered? <Link className="text-primary-600 dark:text-primary-400 font-semibold hover:underline" to="/login">Sign in</Link>
          </p>
        </motion.form>
      </div>
    </div>
  );
}

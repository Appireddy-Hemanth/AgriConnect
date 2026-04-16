import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Users, User, Phone, MapPin, Lock, ArrowLeft, List } from "lucide-react";
import { Button } from "../components/ui";
import { useToast } from "../components/ui/Toast";

export default function RegisterLabour() {
  const [form, setForm] = useState({
    teamSize: "",
    teamLeaderName: "",
    mobile: "",
    village: "",
    mandal: "",
    district: "",
    teamName: "",
    password: "",
    confirmPassword: "",
    workerList: "",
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
  const isValidTeamSize = (value) => {
    const number = Number(value);
    return Number.isInteger(number) && number >= 3 && number <= 15;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isValidTeamSize(form.teamSize)) {
      toast.error("Team size must be between 3 and 15.");
      return;
    }

    if (!isValidPhone(form.mobile)) {
      toast.error("Enter a valid 10-digit mobile number.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...payload } = form;
      const response = await fetch(`${import.meta.env.VITE_API_BASE}/api/auth/register/labour`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          teamSize: Number(form.teamSize),
          workerList: form.workerList
            .split("\n")
            .map((entry) => entry.trim())
            .filter(Boolean)
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Registration failed");
      }

      localStorage.setItem("agrilink_token", data.token);
      localStorage.setItem("agrilink_role", data.user.role);
      toast.success("Team created successfully!");
      navigate(`/dashboard/${data.user.role}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 dark:text-white";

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
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-secondary-400 to-secondary-500 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 font-medium">Labour Team Registration</p>
              <h1 className="text-2xl font-display text-primary-600 dark:text-primary-400">Create a labour team</h1>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input type="number" min="3" max="15" className={inputClass} placeholder="Team size (3-15)" value={form.teamSize} onChange={update("teamSize")} required />
            </div>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="Team leader name" value={form.teamLeaderName} onChange={update("teamLeaderName")} required />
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
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input className={inputClass} placeholder="Team name (username)" value={form.teamName} onChange={update("teamName")} required />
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

          <div className="relative mt-4">
            <List className="absolute left-3 top-4 w-5 h-5 text-slate-400" />
            <textarea
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all min-h-[120px] placeholder:text-slate-400 dark:placeholder:text-slate-500 dark:text-white"
              placeholder="Worker list (one name per line)"
              value={form.workerList}
              onChange={update("workerList")}
            />
          </div>

          <Button type="submit" loading={loading} className="w-full mt-6">
            Create labour team
          </Button>

          <p className="text-sm text-slate-600 dark:text-slate-400 text-center mt-6">
            Already registered? <Link className="text-primary-600 dark:text-primary-400 font-semibold hover:underline" to="/login">Sign in</Link>
          </p>
        </motion.form>
      </div>
    </div>
  );
}

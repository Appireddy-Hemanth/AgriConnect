import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard, Upload, Clock, CheckCircle, Users, Tractor, ArrowLeft, Calendar, MapPin, Phone, IndianRupee, Wheat, Settings, MessageSquare, Banknote, Camera, Wrench, X, Mic, Square, Star, Plus, Wallet, TrendingUp, ArrowDownLeft, ArrowUpRight, AlertTriangle } from "lucide-react";
import Sidebar, { MobileNav } from "../components/Sidebar.jsx";
import StatCard from "../components/StatCard.jsx";
import { Button, Input } from "../components/ui";
import { useToast } from "../components/ui/Toast";
import FarmerNegotiationPanel from "../components/FarmerNegotiationPanel.jsx";
import NegotiationStatusBadge from "../components/NegotiationStatusBadge.jsx";
import PaymentModal from "../components/PaymentModal.jsx";
import DepositModal from "../components/DepositModal.jsx";
import ReviewModal from "../components/ReviewModal.jsx";
import VoiceMicButton from "../components/VoiceMicButton.jsx";
import FieldMic from "../components/FieldMic.jsx";
import { useTranslation } from "../hooks/useTranslation";

const API_BASE = import.meta.env.VITE_API_BASE;

const LABOUR_WORK_TYPES = ["Seeding", "Grass Removal", "Harvesting", "Weeding", "Transplanting"];
const TRACTOR_WORK_TYPES = ["Ploughing", "Seeding", "Leveling", "Tilling"];
const MACHINE_TYPES = ["Tractor", "Harvester", "Drone", "JCB"];

// Helper: convert spoken number words to digits
const WORD_NUMS = {
  zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,
  eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,
  eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,
  eighty:80,ninety:90
};
function wordsToNumber(str) {
  // Already a number? Return as-is
  const direct = Number(str);
  if (!isNaN(direct) && str.trim() !== "") return direct;
  const words = str.toLowerCase().replace(/[,-]/g, " ").split(/\s+/).filter(Boolean);
  let total = 0, current = 0, found = false;
  for (const w of words) {
    if (WORD_NUMS[w] !== undefined) { current += WORD_NUMS[w]; found = true; }
    else if (w === "hundred") { current = (current || 1) * 100; found = true; }
    else if (w === "thousand") { current = (current || 1) * 1000; total += current; current = 0; found = true; }
    else if (w === "lakh" || w === "lac") { current = (current || 1) * 100000; total += current; current = 0; found = true; }
  }
  total += current;
  return found ? total : NaN;
}
// Replace spoken numbers in text with digits
function replaceSpokenNumbers(text) {
  // First handle compound patterns like "five hundred" or "two thousand"
  return text.replace(
    /\b((?:(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|lac)[\s-]*)+)\b/gi,
    (match) => {
      const num = wordsToNumber(match);
      return isNaN(num) ? match : String(num);
    }
  );
}

export default function FarmerDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const { t, language } = useTranslation();

  // Upload work state
  const [workCategory, setWorkCategory] = useState(null); // 'labour' or 'machine'
  const [machineType, setMachineType] = useState(null);
  const [workPhoto, setWorkPhoto] = useState(null);
  const [workPhotoPreview, setWorkPhotoPreview] = useState(null);
  const photoInputRef = useRef(null);
  const [voiceRecording, setVoiceRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const [labourForm, setLabourForm] = useState({
    numberOfLabourers: "",
    workLocation: "",
    workType: "Seeding",
    amountPerLabour: "",
    date: "",
    startTime: "",
    endTime: "",
    contactNumber: "",
    toolsProvided: "without", // "with" or "without"
    latitude: null,
    longitude: null
  });
  const [tractorForm, setTractorForm] = useState({
    workType: "Ploughing",
    acres: "",
    amountPerAcre: "",
    workLocation: "",
    date: "",
    latitude: null,
    longitude: null
  });
  const [harvesterForm, setHarvesterForm] = useState({
    cropType: "",
    acres: "",
    amountPerAcre: "",
    workLocation: "",
    date: "",
    latitude: null,
    longitude: null
  });
  const [droneForm, setDroneForm] = useState({
    workType: "Spraying",
    acres: "",
    amountPerAcre: "",
    workLocation: "",
    date: "",
    latitude: null,
    longitude: null
  });

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/works`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setWorks(data.works || []);
      }
    } catch (err) {
      console.error("Failed to fetch works", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  const currentWorks = works.filter(w => w.status === "Posted");
  const acceptedWorks = works.filter(w => w.status === "Accepted" || w.status === "In Progress" || w.status === "Completed");
  const completedWorks = works.filter(w => w.status === "Completed");
  const unpaidWorks = acceptedWorks.filter(w => !w.payment_status || w.payment_status === "unpaid");
  const escrowWorks = acceptedWorks.filter(w => w.payment_status === "escrow" || w.payment_status === "otp_sent");
  const [paymentHistory, setPaymentHistory] = useState([]);

  // Wallet state
  const [walletBalance, setWalletBalance] = useState(0);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [walletHistory, setWalletHistory] = useState([]);

  // Payment modal state
  const [selectedWorkForPayment, setSelectedWorkForPayment] = useState(null);

  // Review modal state
  const [selectedWorkForReview, setSelectedWorkForReview] = useState(null);
  const [reviewedWorks, setReviewedWorks] = useState(new Set());

  const fetchWalletBalance = useCallback(async () => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/wallet`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setWalletBalance(data.balance || 0);
    } catch (err) {
      console.error("Failed to fetch wallet balance", err);
    }
  }, []);

  const fetchWalletHistory = useCallback(async () => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/wallet/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setWalletHistory(data.transactions || []);
    } catch (err) {
      console.error("Failed to fetch wallet history", err);
    }
  }, []);

  // Fetch wallet balance on mount
  useEffect(() => {
    fetchWalletBalance();
  }, [fetchWalletBalance]);

  const handleDepositComplete = (data) => {
    toast.success(`₹${Number(data.transaction.amount).toLocaleString()} added to wallet!`);
    setWalletBalance(data.balance);
    fetchWalletHistory();
  };

  const handlePaymentComplete = (data) => {
    toast.success("Payment successful!");
    // Immediately update wallet balance if returned from backend
    if (data && data.newBalance !== undefined) {
      setWalletBalance(data.newBalance);
    }
    fetchWorks();
    fetchPaymentHistory();
    fetchWalletBalance();
    fetchWalletHistory();
    setSelectedWorkForPayment(null);
  };

  const fetchPaymentHistory = useCallback(async () => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/payments/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setPaymentHistory(data.transactions || []);
      }
    } catch (err) {
      console.error("Failed to fetch payment history", err);
    }
  }, []);

  // Check which completed works have been reviewed
  const checkReviewedWorks = useCallback(async (completedWorksList) => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const reviewed = new Set();
      for (const work of completedWorksList) {
        const res = await fetch(`${API_BASE}/api/reviews/work/${work.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.reviewed) {
          reviewed.add(work.id);
        }
      }
      setReviewedWorks(reviewed);

      // Auto-prompt review for the first unreviewed completed & paid work
      const unreviewedWork = completedWorksList.find(w => !reviewed.has(w.id) && w.assignee_id && w.payment_status === "completed");
      if (unreviewedWork && !selectedWorkForReview) {
        setSelectedWorkForReview(unreviewedWork);
      }
    } catch (err) {
      console.error("Failed to check reviewed works", err);
    }
  }, []);

  useEffect(() => {
    const completed = works.filter(w => w.status === "Completed");
    if (completed.length > 0) {
      checkReviewedWorks(completed);
    }
  }, [works, checkReviewedWorks]);

  // Get all unreviewed completed works for the banner
  const unreviewedCompletedWorks = completedWorks.filter(w => w.assignee_id && w.payment_status === "completed" && !reviewedWorks.has(w.id));

  const items = [
    { label: t('overview'), icon: LayoutDashboard, onClick: () => setActiveTab("overview") },
    { label: t('uploadWork'), icon: Upload, onClick: () => { setActiveTab("upload"); setWorkCategory(null); setMachineType(null); } },
    { label: t('currentWorks'), icon: Clock, onClick: () => setActiveTab("current") },
    { label: t('acceptedWorks'), icon: CheckCircle, onClick: () => setActiveTab("accepted") },
    { label: t('negotiations'), icon: MessageSquare, onClick: () => setActiveTab("negotiations") },
    { label: t('payments') || 'Payments', icon: Banknote, onClick: () => { setActiveTab("payments"); fetchPaymentHistory(); fetchWalletBalance(); fetchWalletHistory(); } },
    { label: t('reviewAndFeedback') || 'Reviews & Feedback', icon: Star, onClick: () => setActiveTab("reviews"), badge: unreviewedCompletedWorks.length > 0 ? unreviewedCompletedWorks.length : undefined },
    { label: t('profileSettings'), icon: Settings, to: "/profile/settings" }
  ];

  const handleReviewSubmitted = () => {
    toast.success("Review submitted! Thank you for your feedback.");
    const justReviewedId = selectedWorkForReview?.id;
    setSelectedWorkForReview(null);
    // Mark this work as reviewed
    if (justReviewedId) {
      setReviewedWorks(prev => {
        const updated = new Set([...prev, justReviewedId]);
        // Auto-prompt next unreviewed work after a short delay
        setTimeout(() => {
          const nextUnreviewed = completedWorks.find(w => w.assignee_id && w.payment_status === "completed" && !updated.has(w.id));
          if (nextUnreviewed) {
            setSelectedWorkForReview(nextUnreviewed);
          }
        }, 500);
        return updated;
      });
    }
  };

  // Photo handling
  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Photo size must be less than 5MB");
        return;
      }
      setWorkPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setWorkPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setWorkPhoto(null);
    setWorkPhotoPreview(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setVoiceRecording(reader.result);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      toast.info("Recording started...");
    } catch (err) {
      toast.error("Microphone access denied");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingIntervalRef.current);
      toast.success("Voice message recorded!");
    }
  };

  const removeVoiceRecording = () => {
    setVoiceRecording(null);
    setRecordingTime(0);
  };

  const getCurrentLocation = (formType) => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    
    toast.info("Getting your location...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (formType === "labour") {
          setLabourForm({ ...labourForm, latitude, longitude });
        } else if (formType === "tractor") {
          setTractorForm({ ...tractorForm, latitude, longitude });
        } else if (formType === "harvester") {
          setHarvesterForm({ ...harvesterForm, latitude, longitude });
        } else if (formType === "drone") {
          setDroneForm({ ...droneForm, latitude, longitude });
        }
        toast.success("Location captured successfully!");
      },
      (error) => {
        toast.error("Unable to get location. Please enable location services.");
      }
    );
  };

  const handleLabourSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/works`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          category: "labour",
          workType: labourForm.workType,
          details: {
            numberOfLabourers: Number(labourForm.numberOfLabourers),
            contactNumber: labourForm.contactNumber,
            toolsProvided: labourForm.toolsProvided,
            workPhoto: workPhotoPreview || null,
            voiceMessage: voiceRecording || null
          },
          location: { 
            address: labourForm.workLocation,
            latitude: labourForm.latitude,
            longitude: labourForm.longitude
          },
          schedule: {
            date: labourForm.date,
            startTime: labourForm.startTime,
            endTime: labourForm.endTime
          },
          payment: { amountPerLabour: Number(labourForm.amountPerLabour) }
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create work");

      toast.success(t('workPostedSuccess'));
      setLabourForm({
        numberOfLabourers: "", workLocation: "", workType: "Seeding",
        amountPerLabour: "", date: "", startTime: "", endTime: "", contactNumber: "",
        toolsProvided: "without", latitude: null, longitude: null
      });
      removePhoto();
      removeVoiceRecording();
      setWorkCategory(null);
      fetchWorks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMachineSubmit = async (e, formData, type) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/works`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          category: "machine",
          workType: type,
          details: {
            machineType: type,
            acres: Number(formData.acres),
            cropType: formData.cropType || null,
            workSubType: formData.workType || null,
            workPhoto: workPhotoPreview || null,
            voiceMessage: voiceRecording || null
          },
          location: { 
            address: formData.workLocation,
            latitude: formData.latitude,
            longitude: formData.longitude
          },
          schedule: { date: formData.date },
          payment: { amountPerAcre: Number(formData.amountPerAcre) }
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create work");

      toast.success(t('workPostedSuccess'));
      removePhoto();
      removeVoiceRecording();
      setMachineType(null);
      setWorkCategory(null);
      fetchWorks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderUploadWorkSelection = () => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6"
    >
      <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">{t('selectWorkType')}</h2>
      <div className="grid grid-cols-2 gap-4">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setWorkCategory("labour")}
          className="flex flex-col items-center gap-3 px-6 py-8 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 text-white font-semibold text-xl shadow-lg hover:shadow-xl transition-shadow"
        >
          <Users className="w-10 h-10" />
          {t('labourWork')}
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setWorkCategory("machine")}
          className="flex flex-col items-center gap-3 px-6 py-8 rounded-2xl bg-gradient-to-br from-secondary-400 to-secondary-500 text-white font-semibold text-xl shadow-lg hover:shadow-xl transition-shadow"
        >
          <Tractor className="w-10 h-10" />
          {t('machineWork')}
        </motion.button>
      </div>
    </motion.div>
  );

  const renderLabourForm = () => (
    <motion.form 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      onSubmit={handleLabourSubmit} 
      className="glass-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <button 
          type="button" 
          onClick={() => setWorkCategory(null)} 
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          {t('back')}
        </button>
        <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">{t('uploadLabourWork')}</h2>
      </div>

      {/* Per-field voice input info */}
      <div className="mb-4 p-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800 rounded-xl">
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">🎤 Tap the mic icon on any field to fill it by voice</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="number" min="1" required placeholder="Number of labourers"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.numberOfLabourers}
            onChange={(e) => setLabourForm({ ...labourForm, numberOfLabourers: e.target.value })}
          />
          <FieldMic type="number" placeholder="Say number of labourers" onValue={(v) => setLabourForm(p => ({ ...p, numberOfLabourers: v }))} />
        </div>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            required placeholder="Work location"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.workLocation}
            onChange={(e) => setLabourForm({ ...labourForm, workLocation: e.target.value })}
          />
          <FieldMic type="text" placeholder="Say work location" onValue={(v) => setLabourForm(p => ({ ...p, workLocation: v }))} />
        </div>
        <div>
          <Button
            type="button"
            onClick={() => getCurrentLocation("labour")}
            variant="outline"
            className="w-full"
            icon={MapPin}
          >
            {labourForm.latitude ? t('locationCaptured') : t('getMyLocation')}
          </Button>
        </div>
        <div className="relative">
          <Wheat className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <select
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all appearance-none"
            value={labourForm.workType}
            onChange={(e) => setLabourForm({ ...labourForm, workType: e.target.value })}
          >
            {LABOUR_WORK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <FieldMic type="select" options={LABOUR_WORK_TYPES} placeholder="Say work type" onValue={(v) => setLabourForm(p => ({ ...p, workType: v }))} />
        </div>
        <div className="relative">
          <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="number" min="1" required placeholder="Amount per labour"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.amountPerLabour}
            onChange={(e) => setLabourForm({ ...labourForm, amountPerLabour: e.target.value })}
          />
          <FieldMic type="currency" placeholder="Say amount" onValue={(v) => setLabourForm(p => ({ ...p, amountPerLabour: v }))} />
        </div>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="date" required
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.date}
            onChange={(e) => setLabourForm({ ...labourForm, date: e.target.value })}
          />
          <FieldMic type="date" placeholder="Say date like tomorrow, next Monday..." onValue={(v) => setLabourForm(p => ({ ...p, date: v }))} />
        </div>
        <div className="relative">
          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="time" required placeholder="Start time"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.startTime}
            onChange={(e) => setLabourForm({ ...labourForm, startTime: e.target.value })}
          />
          <FieldMic type="time" placeholder="Say start time like 7 AM" onValue={(v) => setLabourForm(p => ({ ...p, startTime: v }))} />
        </div>
        <div className="relative">
          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="time" required placeholder="End time"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.endTime}
            onChange={(e) => setLabourForm({ ...labourForm, endTime: e.target.value })}
          />
          <FieldMic type="time" placeholder="Say end time like 5 PM" onValue={(v) => setLabourForm(p => ({ ...p, endTime: v }))} />
        </div>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="tel" required placeholder="Contact number" pattern="[0-9]{10}"
            className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={labourForm.contactNumber}
            onChange={(e) => setLabourForm({ ...labourForm, contactNumber: e.target.value })}
          />
          <FieldMic type="phone" placeholder="Say phone number" onValue={(v) => setLabourForm(p => ({ ...p, contactNumber: v }))} />
        </div>
      </div>

      {/* Tools Option */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          <Wrench className="inline-block w-4 h-4 mr-2" />
          Tools Requirement
        </label>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setLabourForm({ ...labourForm, toolsProvided: "with" })}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              labourForm.toolsProvided === "with"
                ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                : "border-slate-200 dark:border-slate-700 hover:border-primary-300"
            }`}
          >
            <Wrench className={`w-6 h-6 mx-auto mb-2 ${labourForm.toolsProvided === "with" ? "text-primary-500" : "text-slate-400"}`} />
            <p className={`font-medium ${labourForm.toolsProvided === "with" ? "text-primary-700 dark:text-primary-300" : "text-slate-700 dark:text-slate-300"}`}>
              With Tools
            </p>
            <p className="text-xs text-slate-500 mt-1">Labourers must bring tools</p>
          </button>
          <button
            type="button"
            onClick={() => setLabourForm({ ...labourForm, toolsProvided: "without" })}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              labourForm.toolsProvided === "without"
                ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                : "border-slate-200 dark:border-slate-700 hover:border-primary-300"
            }`}
          >
            <Users className={`w-6 h-6 mx-auto mb-2 ${labourForm.toolsProvided === "without" ? "text-primary-500" : "text-slate-400"}`} />
            <p className={`font-medium ${labourForm.toolsProvided === "without" ? "text-primary-700 dark:text-primary-300" : "text-slate-700 dark:text-slate-300"}`}>
              Without Tools
            </p>
            <p className="text-xs text-slate-500 mt-1">Tools provided by farmer</p>
          </button>
        </div>
      </div>

      {/* Photo Upload */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          <Camera className="inline-block w-4 h-4 mr-2" />
          Work Photo (Optional)
        </label>
        <input
          type="file"
          accept="image/*"
          ref={photoInputRef}
          onChange={handlePhotoSelect}
          className="hidden"
        />
        {workPhotoPreview ? (
          <div className="relative inline-block">
            <img
              src={workPhotoPreview}
              alt="Work preview"
              className="w-40 h-40 object-cover rounded-xl border-2 border-slate-200 dark:border-slate-700"
            />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex flex-col items-center justify-center w-40 h-40 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
          >
            <Camera className="w-8 h-8 text-slate-400 mb-2" />
            <span className="text-sm text-slate-500">Upload Photo</span>
          </button>
        )}
      </div>

      {/* Voice Message */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
          <Mic className="inline-block w-4 h-4 mr-2" />
          Voice Message (Optional)
        </label>
        {voiceRecording ? (
          <div className="flex items-center gap-3 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-xl">
            <audio src={voiceRecording} controls className="flex-1" />
            <button
              type="button"
              onClick={removeVoiceRecording}
              className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl transition-all ${
              isRecording
                ? "bg-red-500 text-white hover:bg-red-600"
                : "border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20"
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-5 h-5" />
                <span>Stop Recording ({recordingTime}s)</span>
              </>
            ) : (
              <>
                <Mic className="w-5 h-5 text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">Record Voice Message</span>
              </>
            )}
          </button>
        )}
      </div>

      <Button type="submit" loading={loading} className="mt-6 w-full sm:w-auto">
        {t('postWork')}
      </Button>
    </motion.form>
  );

  const renderMachineTypeSelection = () => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <button 
          onClick={() => setWorkCategory(null)} 
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">Select Machine Type</h2>
      </div>
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {MACHINE_TYPES.map((type, index) => (
          <motion.button
            key={type}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setMachineType(type)}
            className="flex flex-col items-center gap-2 px-6 py-6 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-lg hover:border-primary-400 hover:shadow-lg transition-all"
          >
            <Tractor className="w-8 h-8 text-primary-500" />
            {type}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );

  const renderTractorForm = () => (
    <motion.form 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      onSubmit={(e) => handleMachineSubmit(e, tractorForm, "Tractor")} 
      className="glass-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <button 
          type="button" 
          onClick={() => setMachineType(null)} 
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">Tractor Work</h2>
      </div>

      {/* Per-field voice input info */}
      <div className="mb-4 p-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800 rounded-xl">
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">🎤 Tap the mic icon on any field to fill it by voice</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          <select
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.workType}
            onChange={(e) => setTractorForm({ ...tractorForm, workType: e.target.value })}
          >
            {TRACTOR_WORK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <FieldMic type="select" options={TRACTOR_WORK_TYPES} placeholder="Say work type" onValue={(v) => setTractorForm(p => ({ ...p, workType: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="0.5" step="0.5" required placeholder="Number of acres"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.acres}
            onChange={(e) => setTractorForm({ ...tractorForm, acres: e.target.value })}
          />
          <FieldMic type="number" placeholder="Say number of acres" onValue={(v) => setTractorForm(p => ({ ...p, acres: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="1" required placeholder="Amount per acre (₹)"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.amountPerAcre}
            onChange={(e) => setTractorForm({ ...tractorForm, amountPerAcre: e.target.value })}
          />
          <FieldMic type="currency" placeholder="Say amount per acre" onValue={(v) => setTractorForm(p => ({ ...p, amountPerAcre: v }))} />
        </div>
        <div className="relative">
          <input
            required placeholder="Work location"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.workLocation}
            onChange={(e) => setTractorForm({ ...tractorForm, workLocation: e.target.value })}
          />
          <FieldMic type="text" placeholder="Say work location" onValue={(v) => setTractorForm(p => ({ ...p, workLocation: v }))} />
        </div>
        <div className="relative">
          <input
            type="date" required
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.date}
            onChange={(e) => setTractorForm({ ...tractorForm, date: e.target.value })}
          />
          <FieldMic type="date" placeholder="Say date like tomorrow, next Monday..." onValue={(v) => setTractorForm(p => ({ ...p, date: v }))} />
        </div>
        <div className="md:col-span-2">
          <Button
            type="button"
            onClick={() => getCurrentLocation("tractor")}
            variant="outline"
            className="w-full"
            icon={MapPin}
          >
            {tractorForm.latitude ? "Location Captured ✓" : "Get My Location"}
          </Button>
        </div>
      </div>

      {/* Photo Upload */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          <Camera className="w-4 h-4 inline mr-2" />
          Work Photo (Optional)
        </label>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        {workPhotoPreview ? (
          <div className="relative inline-block">
            <img 
              src={workPhotoPreview} 
              alt="Work preview" 
              className="w-32 h-32 object-cover rounded-xl border-2 border-primary-500"
            />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
          >
            <Camera className="w-5 h-5 text-slate-400" />
            <span className="text-slate-500 dark:text-slate-400">Upload photo of work area</span>
          </button>
        )}
      </div>

      <Button type="submit" loading={loading} className="mt-6 w-full sm:w-auto">
        Post Tractor Work
      </Button>
    </motion.form>
  );

  const renderHarvesterForm = () => (
    <motion.form 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      onSubmit={(e) => handleMachineSubmit(e, harvesterForm, "Harvester")} 
      className="glass-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <button 
          type="button" 
          onClick={() => setMachineType(null)} 
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">Harvester Work</h2>
      </div>

      {/* Per-field voice input info */}
      <div className="mb-4 p-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800 rounded-xl">
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">🎤 Tap the mic icon on any field to fill it by voice</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          <input
            required placeholder="Crop type"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={harvesterForm.cropType}
            onChange={(e) => setHarvesterForm({ ...harvesterForm, cropType: e.target.value })}
          />
          <FieldMic type="text" placeholder="Say crop type like Rice, Wheat..." onValue={(v) => setHarvesterForm(p => ({ ...p, cropType: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="0.5" step="0.5" required placeholder="Number of acres"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={harvesterForm.acres}
            onChange={(e) => setHarvesterForm({ ...harvesterForm, acres: e.target.value })}
          />
          <FieldMic type="number" placeholder="Say number of acres" onValue={(v) => setHarvesterForm(p => ({ ...p, acres: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="1" required placeholder="Amount per acre (₹)"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={harvesterForm.amountPerAcre}
            onChange={(e) => setHarvesterForm({ ...harvesterForm, amountPerAcre: e.target.value })}
          />
          <FieldMic type="currency" placeholder="Say amount per acre" onValue={(v) => setHarvesterForm(p => ({ ...p, amountPerAcre: v }))} />
        </div>
        <div className="relative">
          <input
            required placeholder="Work location"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={harvesterForm.workLocation}
            onChange={(e) => setHarvesterForm({ ...harvesterForm, workLocation: e.target.value })}
          />
          <FieldMic type="text" placeholder="Say work location" onValue={(v) => setHarvesterForm(p => ({ ...p, workLocation: v }))} />
        </div>
        <div className="relative">
          <input
            type="date" required
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={harvesterForm.date}
            onChange={(e) => setHarvesterForm({ ...harvesterForm, date: e.target.value })}
          />
          <FieldMic type="date" placeholder="Say date like tomorrow, next Monday..." onValue={(v) => setHarvesterForm(p => ({ ...p, date: v }))} />
        </div>
        <div className="md:col-span-2">
          <Button
            type="button"
            onClick={() => getCurrentLocation("harvester")}
            variant="outline"
            className="w-full"
            icon={MapPin}
          >
            {harvesterForm.latitude ? "Location Captured ✓" : "Get My Location"}
          </Button>
        </div>
      </div>

      {/* Photo Upload */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          <Camera className="w-4 h-4 inline mr-2" />
          Work Photo (Optional)
        </label>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        {workPhotoPreview ? (
          <div className="relative inline-block">
            <img 
              src={workPhotoPreview} 
              alt="Work preview" 
              className="w-32 h-32 object-cover rounded-xl border-2 border-primary-500"
            />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
          >
            <Camera className="w-5 h-5 text-slate-400" />
            <span className="text-slate-500 dark:text-slate-400">Upload photo of work area</span>
          </button>
        )}
      </div>

      <Button type="submit" loading={loading} className="mt-6 w-full sm:w-auto">
        Post Harvester Work
      </Button>
    </motion.form>
  );

  const renderDroneForm = () => (
    <motion.form 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      onSubmit={(e) => handleMachineSubmit(e, droneForm, "Drone")} 
      className="glass-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <button 
          type="button" 
          onClick={() => setMachineType(null)} 
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">Drone Work</h2>
      </div>

      {/* Per-field voice input info */}
      <div className="mb-4 p-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800 rounded-xl">
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">🎤 Tap the mic icon on any field to fill it by voice</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          <select
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={droneForm.workType}
            onChange={(e) => setDroneForm({ ...droneForm, workType: e.target.value })}
          >
            <option value="Spraying">Spraying</option>
            <option value="Surveying">Surveying</option>
            <option value="Seeding">Seeding</option>
          </select>
          <FieldMic type="select" options={["Spraying","Surveying","Seeding"]} placeholder="Say work type" onValue={(v) => setDroneForm(p => ({ ...p, workType: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="0.5" step="0.5" required placeholder="Number of acres"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={droneForm.acres}
            onChange={(e) => setDroneForm({ ...droneForm, acres: e.target.value })}
          />
          <FieldMic type="number" placeholder="Say number of acres" onValue={(v) => setDroneForm(p => ({ ...p, acres: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="1" required placeholder="Amount per acre (₹)"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={droneForm.amountPerAcre}
            onChange={(e) => setDroneForm({ ...droneForm, amountPerAcre: e.target.value })}
          />
          <FieldMic type="currency" placeholder="Say amount per acre" onValue={(v) => setDroneForm(p => ({ ...p, amountPerAcre: v }))} />
        </div>
        <div className="relative">
          <input
            required placeholder="Work location"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={droneForm.workLocation}
            onChange={(e) => setDroneForm({ ...droneForm, workLocation: e.target.value })}
          />
          <FieldMic type="text" placeholder="Say work location" onValue={(v) => setDroneForm(p => ({ ...p, workLocation: v }))} />
        </div>
        <div className="relative">
          <input
            type="date" required
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={droneForm.date}
            onChange={(e) => setDroneForm({ ...droneForm, date: e.target.value })}
          />
          <FieldMic type="date" placeholder="Say date like tomorrow, next Monday..." onValue={(v) => setDroneForm(p => ({ ...p, date: v }))} />
        </div>
        <div className="md:col-span-2">
          <Button
            type="button"
            onClick={() => getCurrentLocation("drone")}
            variant="outline"
            className="w-full"
            icon={MapPin}
          >
            {droneForm.latitude ? "Location Captured ✓" : "Get My Location"}
          </Button>
        </div>
      </div>

      {/* Photo Upload */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          <Camera className="w-4 h-4 inline mr-2" />
          Work Photo (Optional)
        </label>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        {workPhotoPreview ? (
          <div className="relative inline-block">
            <img 
              src={workPhotoPreview} 
              alt="Work preview" 
              className="w-32 h-32 object-cover rounded-xl border-2 border-primary-500"
            />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
          >
            <Camera className="w-5 h-5 text-slate-400" />
            <span className="text-slate-500 dark:text-slate-400">Upload photo of work area</span>
          </button>
        )}
      </div>

      <Button type="submit" loading={loading} className="mt-6 w-full sm:w-auto">
        Post Drone Work
      </Button>
    </motion.form>
  );

  const renderJCBForm = () => (
    <motion.form 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      onSubmit={(e) => handleMachineSubmit(e, tractorForm, "JCB")} 
      className="glass-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <button 
          type="button" 
          onClick={() => setMachineType(null)} 
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">JCB Work</h2>
      </div>

      {/* Per-field voice input info */}
      <div className="mb-4 p-2.5 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800 rounded-xl">
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">🎤 Tap the mic icon on any field to fill it by voice</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          <select
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.workType}
            onChange={(e) => setTractorForm({ ...tractorForm, workType: e.target.value })}
          >
            <option value="Digging">Digging</option>
            <option value="Leveling">Leveling</option>
            <option value="Loading">Loading</option>
          </select>
          <FieldMic type="select" options={["Digging","Leveling","Loading"]} placeholder="Say work type" onValue={(v) => setTractorForm(p => ({ ...p, workType: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="1" required placeholder="Hours needed"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.acres}
            onChange={(e) => setTractorForm({ ...tractorForm, acres: e.target.value })}
          />
          <FieldMic type="number" placeholder="Say number of hours" onValue={(v) => setTractorForm(p => ({ ...p, acres: v }))} />
        </div>
        <div className="relative">
          <input
            type="number" min="1" required placeholder="Amount per hour (₹)"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.amountPerAcre}
            onChange={(e) => setTractorForm({ ...tractorForm, amountPerAcre: e.target.value })}
          />
          <FieldMic type="currency" placeholder="Say amount per hour" onValue={(v) => setTractorForm(p => ({ ...p, amountPerAcre: v }))} />
        </div>
        <div className="relative">
          <input
            required placeholder="Work location"
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.workLocation}
            onChange={(e) => setTractorForm({ ...tractorForm, workLocation: e.target.value })}
          />
          <FieldMic type="text" placeholder="Say work location" onValue={(v) => setTractorForm(p => ({ ...p, workLocation: v }))} />
        </div>
        <div className="relative">
          <input
            type="date" required
            className="w-full px-4 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            value={tractorForm.date}
            onChange={(e) => setTractorForm({ ...tractorForm, date: e.target.value })}
          />
          <FieldMic type="date" placeholder="Say date like tomorrow, next Monday..." onValue={(v) => setTractorForm(p => ({ ...p, date: v }))} />
        </div>
      </div>

      {/* Photo Upload */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          <Camera className="w-4 h-4 inline mr-2" />
          Work Photo (Optional)
        </label>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        {workPhotoPreview ? (
          <div className="relative inline-block">
            <img 
              src={workPhotoPreview} 
              alt="Work preview" 
              className="w-32 h-32 object-cover rounded-xl border-2 border-primary-500"
            />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
          >
            <Camera className="w-5 h-5 text-slate-400" />
            <span className="text-slate-500 dark:text-slate-400">Upload photo of work area</span>
          </button>
        )}
      </div>

      <Button type="submit" loading={loading} className="mt-6 w-full sm:w-auto">
        Post JCB Work
      </Button>
    </motion.form>
  );

  const renderUploadContent = () => {
    if (!workCategory) return renderUploadWorkSelection();
    if (workCategory === "labour") return renderLabourForm();
    if (workCategory === "machine") {
      if (!machineType) return renderMachineTypeSelection();
      if (machineType === "Tractor") return renderTractorForm();
      if (machineType === "Harvester") return renderHarvesterForm();
      if (machineType === "Drone") return renderDroneForm();
      if (machineType === "JCB") return renderJCBForm();
    }
    return null;
  };

  const renderWorkCard = (work, index, showPayButton = false) => {
    // Calculate total amount for display
    const getTotalAmount = () => {
      if (work.price_final) return Number(work.price_final);
      const payment = work.payment || {};
      const details = work.details || {};
      if (payment.totalAmount) return Number(payment.totalAmount);
      if (payment.amountPerAcre && details.acres) return payment.amountPerAcre * details.acres;
      if (payment.amountPerLabour && details.numberOfLabourers) return payment.amountPerLabour * details.numberOfLabourers;
      return work.price_original || 0;
    };
    const totalAmount = getTotalAmount();
    const isPaid = work.payment_status === "completed";
    const isInEscrow = work.payment_status === "escrow" || work.payment_status === "otp_sent";
    const canPay = (work.status === "Accepted" || work.status === "In Progress" || work.status === "Completed") && !isPaid && !isInEscrow;

    return (
      <motion.div 
        key={work.id} 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="glass-card p-5 hover:shadow-lg transition-shadow"
      >
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-lg font-semibold text-primary-600 dark:text-primary-400">{work.work_type}</h3>
          <div className="flex items-center gap-2">
            {isPaid && (
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                Paid
              </span>
            )}
            {work.payment_status === "escrow" && (
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                In Escrow
              </span>
            )}
            {work.payment_status === "otp_sent" && (
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                Verify OTP
              </span>
            )}
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              work.status === "Posted" ? "bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400" :
              work.status === "Accepted" ? "bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400" :
              work.status === "In Progress" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
              "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            }`}>
              {work.status}
            </span>
          </div>
        </div>
        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">Category:</span> 
            <span className="capitalize">{work.category}</span>
          </p>
          {/* Assigned Labour / Machine Name */}
          {work.assignee_name && (
            <p className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-500" />
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {work.category === "machine" ? "Assigned Operator:" : "Assigned Labour:"}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                {work.assigned_labours && work.assigned_labours.length > 1
                  ? work.assigned_labours.map(l => l.name).join(", ")
                  : work.assignee_name}
              </span>
            </p>
          )}
          {/* Selected team workers (if any) */}
          {work.selected_workers && Array.isArray(work.selected_workers) && work.selected_workers.length > 0 && (
            <p className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" />
              <span className="font-medium text-slate-700 dark:text-slate-300">Team Members:</span>
              <span className="text-blue-600 dark:text-blue-400">{work.selected_workers.join(", ")}</span>
            </p>
          )}
          {work.location?.address && (
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary-500" />
              {work.location.address}
            </p>
          )}
          {work.schedule?.date && (
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-500" />
              {work.schedule.date}
            </p>
          )}
          {work.payment?.amountPerLabour && (
            <p className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-secondary-500" />
              ₹{work.payment.amountPerLabour}/labour
            </p>
          )}
          {work.payment?.amountPerAcre && (
            <p className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-secondary-500" />
              ₹{work.payment.amountPerAcre}/acre
            </p>
          )}
          {work.details?.numberOfLabourers && (
            <p className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-500" />
              {work.details.numberOfLabourers} labourers needed
            </p>
          )}
          {work.details?.acres && (
            <p className="flex items-center gap-2">
              <Wheat className="w-4 h-4 text-primary-500" />
              {work.details.acres} acres
            </p>
          )}
          {/* Total Amount & Payment Status */}
          {totalAmount > 0 && (
            <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-700">
              <p className="flex items-center justify-between">
                <span className="font-medium text-slate-700 dark:text-slate-300">Total:</span>
                <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                  ₹{totalAmount.toLocaleString()}
                </span>
              </p>
            </div>
          )}
        </div>
        {/* Pay Now Button */}
        {showPayButton && canPay && (
          <div className="mt-4">
            <Button
              onClick={() => setSelectedWorkForPayment(work)}
              className="w-full"
              icon={Banknote}
            >
              Pay Now - ₹{totalAmount.toLocaleString()}
            </Button>
          </div>
        )}
        {showPayButton && isInEscrow && (
          <div className="mt-4">
            <Button
              onClick={() => setSelectedWorkForPayment(work)}
              className="w-full bg-amber-500 hover:bg-amber-600"
              icon={Banknote}
            >
              {work.payment_status === "otp_sent" ? "Verify OTP" : "Continue Payment"}
            </Button>
          </div>
        )}
        {/* Rate Worker Button - only for completed & paid works */}
        {work.status === "Completed" && isPaid && work.assignee_id && (
          <div className="mt-3">
            {reviewedWorks.has(work.id) ? (
              <div className="flex items-center gap-2 justify-center py-2 px-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium text-green-600 dark:text-green-400">Reviewed</span>
              </div>
            ) : (
              <Button
                onClick={() => setSelectedWorkForReview(work)}
                variant="secondary"
                className="w-full"
                icon={Star}
              >
                Rate Worker
              </Button>
            )}
          </div>
        )}
      </motion.div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case "upload":
        return renderUploadContent();
      case "current":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">Current Works (Awaiting Acceptance)</h2>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              </div>
            ) : currentWorks.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-400">No current works posted. Upload a new work to get started.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">{currentWorks.map((w, i) => renderWorkCard(w, i))}</div>
            )}
          </motion.div>
        );
      case "accepted":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">Accepted Works</h2>
              {unpaidWorks.length > 0 && (
                <span className="text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Banknote className="w-4 h-4" />
                  {unpaidWorks.length} payment{unpaidWorks.length > 1 ? 's' : ''} pending
                </span>
              )}
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              </div>
            ) : acceptedWorks.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-400">No works have been accepted yet.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">{acceptedWorks.map((w, i) => renderWorkCard(w, i, true))}</div>
            )}
          </motion.div>
        );
      case "payments":
        const totalSpent = paymentHistory.reduce((sum, t) => sum + Number(t.amount || 0), 0);
        const paidWorksList = acceptedWorks.filter(w => w.payment_status === "completed");
        const escrowWorksList = acceptedWorks.filter(w => w.payment_status === "escrow" || w.payment_status === "otp_sent");
        const unpaidWorksList = acceptedWorks.filter(w => !w.payment_status || w.payment_status === "unpaid");
        
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Wallet Balance Card */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-500 via-emerald-500 to-teal-600 p-6 text-white shadow-xl shadow-green-500/20"
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                      <Wallet className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-white/80 text-sm">Wallet Balance</p>
                      <p className="text-3xl font-bold">₹{Number(walletBalance).toLocaleString()}</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowDepositModal(true)}
                    className="!bg-white/20 hover:!bg-white/30 backdrop-blur-sm border border-white/30 !text-white"
                    icon={Plus}
                  >
                    Add Money
                  </Button>
                </div>
                {walletHistory.length > 0 && (
                  <div className="flex items-center gap-4 text-sm text-white/70 mt-2">
                    <span className="flex items-center gap-1">
                      <ArrowDownLeft className="w-3 h-3" />
                      Last deposit: ₹{Number(walletHistory.find(t => t.type === 'deposit')?.amount || 0).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="glass-card p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">Total Spent</p>
                <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">₹{totalSpent.toLocaleString()}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">Payments Made</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{paidWorksList.length}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">Pending</p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{unpaidWorksList.length}</p>
              </div>
            </div>

            {/* Pending Payments - Pay Now */}
            {unpaidWorksList.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="text-2xl font-display text-amber-600 dark:text-amber-400 mb-4 flex items-center gap-2">
                  <Banknote className="w-6 h-6" />
                  Pending Payments
                </h2>
                <div className="space-y-3">
                  {unpaidWorksList.map((work) => {
                    const amt = work.price_final || work.price_original || 0;
                    return (
                      <motion.div
                        key={work.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-900/20 rounded-2xl"
                      >
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">{work.work_type}</p>
                          <p className="text-sm text-slate-500">
                            {work.category === "labour" ? "Labour" : "Machine"} • {work.status} • {work.schedule?.date || "No date"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-bold text-amber-600 dark:text-amber-400">
                            ₹{Number(amt).toLocaleString()}
                          </p>
                          <Button
                            onClick={() => setSelectedWorkForPayment(work)}
                            icon={Banknote}
                            className="whitespace-nowrap"
                          >
                            Pay Now
                          </Button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Wallet Transaction History */}
            {walletHistory.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="text-xl font-display text-emerald-600 dark:text-emerald-400 mb-4 flex items-center gap-2">
                  <Wallet className="w-5 h-5" />
                  Wallet Transactions
                </h2>
                <div className="space-y-2">
                  {walletHistory.slice(0, 5).map((wt) => (
                    <div
                      key={wt.id}
                      className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          wt.type === 'deposit' 
                            ? 'bg-green-100 dark:bg-green-900/30' 
                            : 'bg-red-100 dark:bg-red-900/30'
                        }`}>
                          {wt.type === 'deposit' 
                            ? <ArrowDownLeft className="w-4 h-4 text-green-600 dark:text-green-400" />
                            : <ArrowUpRight className="w-4 h-4 text-red-600 dark:text-red-400" />
                          }
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {wt.type === 'deposit' ? 'Money Added' : 'Payment Deducted'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(wt.created_at).toLocaleDateString()} • {wt.payment_method}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${
                          wt.type === 'deposit' 
                            ? 'text-green-600 dark:text-green-400' 
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {wt.type === 'deposit' ? '+' : '-'}₹{Number(wt.amount).toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500">Bal: ₹{Number(wt.balance_after).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment History */}
            <div className="glass-card p-6">
              <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">Payment History</h2>
              {paymentHistory.length === 0 ? (
                <div className="text-center py-12">
                  <Banknote className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">No payments made yet.</p>
                  <p className="text-sm text-slate-500 mt-2">Once you pay workers, the history will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentHistory.map((transaction) => (
                    <motion.div
                      key={transaction.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {transaction.work_type || `Work #${transaction.work_id}`}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            To: {transaction.provider_name || "Worker"} • {new Date(transaction.payment_date || transaction.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600 dark:text-green-400">
                          ₹{Number(transaction.amount).toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">{transaction.payment_method}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        );
      case "negotiations":
        // Get works with active negotiations
        const worksWithNegotiations = works.filter(w => 
          w.negotiation_status === "active" || w.negotiation_status === "agreed"
        );
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="glass-card p-6">
              <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">
                Negotiations
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                View and respond to bargaining offers from providers on your posted works.
              </p>
              
              {worksWithNegotiations.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">No active negotiations on your works.</p>
                  <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">
                    When providers send bargain offers, they'll appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {worksWithNegotiations.map((work) => (
                    <motion.div
                      key={work.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-primary-600 dark:text-primary-400">
                            {work.work_type}
                          </h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {work.category === "labour" ? "Labour Work" : "Machine Work"} • 
                            Posted {new Date(work.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <NegotiationStatusBadge 
                          status={work.negotiation_status} 
                          viewerRole="farmer"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <MapPin className="w-4 h-4" />
                          {work.location?.address || "No location"}
                        </div>
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <IndianRupee className="w-4 h-4" />
                          Original: ₹{work.price_original?.toLocaleString() || "N/A"}
                        </div>
                      </div>
                      
                      {work.price_final && (
                        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
                          <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                            Final Agreed Price: ₹{work.price_final.toLocaleString()}
                          </p>
                        </div>
                      )}
                      
                      <FarmerNegotiationPanel 
                        workId={work.id} 
                        onNegotiationUpdate={fetchWorks}
                        toast={toast}
                      />
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
            
            {/* All Posted Works with negotiation status */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-4">
                All Posted Works
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {currentWorks.map((work, i) => (
                  <div 
                    key={work.id}
                    className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl flex justify-between items-center"
                  >
                    <div>
                      <p className="font-medium text-slate-700 dark:text-slate-300">{work.work_type}</p>
                      <p className="text-sm text-slate-500">₹{work.price_original?.toLocaleString() || "N/A"}</p>
                    </div>
                    <NegotiationStatusBadge 
                      status={work.negotiation_status || "none"} 
                      viewerRole="farmer"
                      size="xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        );
      case "reviews":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="glass-card p-6">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">
                  {t('reviewAndFeedback') || 'Reviews & Feedback'}
                </h2>
                {unreviewedCompletedWorks.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-3 py-1 rounded-full">
                    <AlertTriangle className="w-4 h-4" />
                    {unreviewedCompletedWorks.length} {t('pendingReviews') || 'pending'}
                  </span>
                )}
              </div>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                {t('requiredAfterCompletion') || 'Provide your review and feedback for completed works. This is required after work completion.'}
              </p>

              {/* Unreviewed Completed Works */}
              {unreviewedCompletedWorks.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-amber-700 dark:text-amber-400 mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    {t('reviewRequired') || 'Review Required'}
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {unreviewedCompletedWorks.map((work, index) => (
                      <motion.div
                        key={work.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-4 bg-amber-50 dark:bg-amber-900/10 border-2 border-amber-200 dark:border-amber-800 rounded-2xl"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-semibold text-slate-800 dark:text-slate-200">{work.work_type}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {work.category === 'labour' ? '👷 Labour' : '🚜 Machine'} • {work.assignee_name || 'Assigned Worker'}
                            </p>
                          </div>
                          <span className="text-xs bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200 px-2 py-1 rounded-full font-medium">
                            Needs Review
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mb-3 text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {work.location?.address || work.location || 'N/A'}
                          </div>
                          <div className="flex items-center gap-1">
                            <IndianRupee className="w-3 h-3" />
                            ₹{(work.price_final || work.price_original || 0).toLocaleString()}
                          </div>
                        </div>
                        <Button
                          onClick={() => setSelectedWorkForReview(work)}
                          variant="primary"
                          className="w-full"
                          icon={Star}
                        >
                          {t('rateWorker') || 'Give Review & Feedback'}
                        </Button>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Already Reviewed Works */}
              {completedWorks.filter(w => w.assignee_id && reviewedWorks.has(w.id)).length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-green-700 dark:text-green-400 mb-4 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    {t('reviewed') || 'Reviewed'}
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {completedWorks.filter(w => w.assignee_id && reviewedWorks.has(w.id)).map((work, index) => (
                      <motion.div
                        key={work.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="p-4 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-2xl"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold text-slate-800 dark:text-slate-200">{work.work_type}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {work.category === 'labour' ? '👷 Labour' : '🚜 Machine'} • {work.assignee_name || 'Assigned Worker'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-xs font-medium">{t('reviewed') || 'Reviewed'}</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* No completed works at all */}
              {completedWorks.filter(w => w.assignee_id).length === 0 && (
                <div className="text-center py-12">
                  <Star className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">No completed works to review yet.</p>
                  <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">
                    Once your works are completed by labour or machine providers, you can give reviews and feedback here.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        );
      default:
        return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <header>
              <h1 className="text-3xl font-display text-green-700 dark:text-green-400 flex items-center gap-3">
                <span className="text-4xl">🌾</span> Work Overview
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">Post new work and track every stage of the lifecycle.</p>
            </header>

            {/* Pending Reviews Banner */}
            {unreviewedCompletedWorks.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 border-2 border-amber-300 dark:border-amber-700 rounded-2xl p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300">
                      {unreviewedCompletedWorks.length} Review{unreviewedCompletedWorks.length > 1 ? 's' : ''} Pending
                    </h3>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                      Please provide your review and feedback for completed works. This helps improve service quality.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {unreviewedCompletedWorks.slice(0, 3).map(work => (
                        <Button
                          key={work.id}
                          onClick={() => setSelectedWorkForReview(work)}
                          variant="secondary"
                          className="!py-1.5 !px-3 !text-xs"
                          icon={Star}
                        >
                          Review: {work.work_type}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard title="Posted" value={String(currentWorks.length).padStart(2, "0")} hint="Awaiting acceptance" />
              <StatCard title="In Progress" value={String(acceptedWorks.length).padStart(2, "0")} hint="Active jobs" />
              <StatCard title="Completed" value={String(completedWorks.length).padStart(2, "0")} hint="Total completed" />
            </div>
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6 border-l-4 border-green-500"
            >
              <h2 className="text-xl font-semibold text-green-700 dark:text-green-400 flex items-center gap-2">
                <span>🚀</span> Quick Actions
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  onClick={() => { setActiveTab("upload"); setWorkCategory("labour"); }}
                  icon={Users}
                >
                  Upload Labour Work
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => { setActiveTab("upload"); setWorkCategory("machine"); }}
                  icon={Tractor}
                >
                  Upload Machine Work
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setActiveTab("current")}
                  icon={Clock}
                >
                  View Current Works
                </Button>
              </div>
            </motion.div>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden" style={{
      backgroundImage: 'url(/farm-bg.png)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    }}>
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/30" />
      
      {/* Crop elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-[0.15] dark:opacity-[0.08]">
        <div className="absolute top-20 right-10 text-5xl animate-sway">🌾</div>
        <div className="absolute top-40 left-20 text-4xl animate-float" style={{animationDelay: '1s'}}>🌱</div>
        <div className="absolute bottom-40 right-1/4 text-5xl animate-sway" style={{animationDelay: '2s'}}>🌾</div>
        <div className="absolute top-1/2 right-10 text-4xl animate-float" style={{animationDelay: '0.5s'}}>🌿</div>
        <div className="absolute bottom-20 left-10 text-3xl animate-sway" style={{animationDelay: '1.5s'}}>🌾</div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 relative z-10">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Sidebar title="Farmer Dashboard" items={items} activeLabel={
            activeTab === "overview" ? t('overview') :
            activeTab === "upload" ? t('uploadWork') :
            activeTab === "current" ? t('currentWorks') :
            activeTab === "negotiations" ? t('negotiations') :
            activeTab === "payments" ? (t('payments') || 'Payments') :
            activeTab === "reviews" ? (t('reviewAndFeedback') || 'Reviews & Feedback') :
            t('acceptedWorks')
          } />
          <main className="min-h-[calc(100vh-8rem)]">
            <AnimatePresence mode="wait">
              {renderContent()}
            </AnimatePresence>
          </main>
        </div>
      </div>
      <MobileNav items={items} activeLabel={
        activeTab === "overview" ? t('overview') :
        activeTab === "upload" ? t('uploadWork') :
        activeTab === "current" ? t('currentWorks') :
        activeTab === "negotiations" ? t('negotiations') :
        activeTab === "payments" ? (t('payments') || 'Payments') :
        activeTab === "reviews" ? (t('reviewAndFeedback') || 'Reviews & Feedback') :
        t('acceptedWorks')
      } />
      
      {/* Payment Modal */}
      {selectedWorkForPayment && (
        <PaymentModal
          work={selectedWorkForPayment}
          onClose={() => setSelectedWorkForPayment(null)}
          onPaymentComplete={handlePaymentComplete}
          walletBalance={walletBalance}
        />
      )}

      {/* Deposit Modal */}
      {showDepositModal && (
        <DepositModal
          onClose={() => setShowDepositModal(false)}
          onDepositComplete={handleDepositComplete}
          currentBalance={walletBalance}
        />
      )}

      {/* Review Modal */}
      <ReviewModal
        isOpen={!!selectedWorkForReview}
        onClose={() => setSelectedWorkForReview(null)}
        work={selectedWorkForReview}
        onReviewSubmitted={handleReviewSubmitted}
        isMandatory={true}
      />
    </div>
  );
}

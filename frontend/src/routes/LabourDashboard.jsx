import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard, Clock, CheckCircle, Users, MapPin, Calendar, Phone, IndianRupee, Briefcase, X, UserPlus, Trash2, Edit2, Settings, MessageSquare, Banknote, Mic, Star } from "lucide-react";
import Sidebar, { MobileNav } from "../components/Sidebar.jsx";
import StatCard from "../components/StatCard.jsx";
import { Button, Modal } from "../components/ui";
import { useToast } from "../components/ui/Toast";
import BargainModal from "../components/BargainModal.jsx";
import NegotiationStatusBadge, { PriceDisplay } from "../components/NegotiationStatusBadge.jsx";
import RatingBadge from "../components/RatingBadge.jsx";
import StarRating from "../components/StarRating.jsx";
import VoiceListenButton from "../components/VoiceListenButton.jsx";
import { useTranslation } from "../hooks/useTranslation";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function LabourDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [selectedWork, setSelectedWork] = useState(null);
  const [selectedWorkers, setSelectedWorkers] = useState([]);
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [showManageWorkersModal, setShowManageWorkersModal] = useState(false);
  const [newWorkerName, setNewWorkerName] = useState("");
  const [editingWorkerList, setEditingWorkerList] = useState([]);
  const [showBargainModal, setShowBargainModal] = useState(false);
  const [bargainWork, setBargainWork] = useState(null);
  const [myNegotiations, setMyNegotiations] = useState([]);
  const [bargainLoading, setBargainLoading] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [myRating, setMyRating] = useState({ average_rating: 0, total_reviews: 0 });
  const [myReviews, setMyReviews] = useState([]);
  const toast = useToast();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const items = [
    { label: t('overview'), icon: LayoutDashboard, onClick: () => setActiveTab("overview") },
    { label: t('currentWorks'), icon: Clock, onClick: () => setActiveTab("current") },
    { label: t('acceptedWorks'), icon: CheckCircle, onClick: () => setActiveTab("accepted") },
    { label: t('negotiations'), icon: MessageSquare, onClick: () => setActiveTab("negotiations") },
    { label: t('payments'), icon: Banknote, onClick: () => { setActiveTab("payments"); fetchPaymentHistory(); } },
    { label: "My Reviews", icon: Star, onClick: () => { setActiveTab("reviews"); if (userProfile) fetchMyReviews(userProfile.id); } },
    { label: t('profileSettings'), icon: Settings, to: "/profile/settings" }
  ];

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

  const fetchMyNegotiations = useCallback(async () => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/negotiations/my-negotiations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMyNegotiations(data.negotiations || []);
      }
    } catch (err) {
      console.error("Failed to fetch negotiations", err);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUserProfile(data.user);
      }
    } catch (err) {
      console.error("Failed to fetch profile", err);
    }
  }, []);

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

  const fetchMyRating = useCallback(async () => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/reviews/my-rating`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMyRating({ average_rating: data.average_rating, total_reviews: data.total_reviews });
      }
    } catch (err) {
      console.error("Failed to fetch my rating", err);
    }
  }, []);

  const fetchMyReviews = useCallback(async (userId) => {
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/reviews/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMyReviews(data.reviews || []);
      }
    } catch (err) {
      console.error("Failed to fetch reviews", err);
    }
  }, []);

  useEffect(() => {
    fetchWorks();
    fetchProfile();
    fetchMyNegotiations();
    fetchMyRating();
  }, [fetchWorks, fetchProfile, fetchMyNegotiations, fetchMyRating]);

  // Get negotiation for a specific work (using String for type coercion)
  const getNegotiationForWork = (workId) => {
    return myNegotiations.find(n => String(n.work_id) === String(workId));
  };

  // Check if work can be accepted (no active negotiation unless agreed)
  const canAcceptWork = (work) => {
    const negotiation = getNegotiationForWork(work.id);
    if (!negotiation) return true;
    return negotiation.status === "agreed";
  };

  // Handle bargain button click
  const handleBargainClick = (work) => {
    setBargainWork(work);
    setShowBargainModal(true);
  };

  // Submit bargain offer
  const handleBargainSubmit = async ({ workId, offerPrice, message }) => {
    setBargainLoading(true);
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/negotiations/create`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ workId, offerPrice, message })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to send offer");
      }
      toast.success("Offer sent successfully!");
      fetchMyNegotiations();
    } catch (err) {
      toast.error(err.message);
      throw err;
    } finally {
      setBargainLoading(false);
    }
  };

  // Respond to negotiation (accept/reject/counter)
  const handleBargainRespond = async ({ negotiationId, action, counterPrice, message }) => {
    setBargainLoading(true);
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/negotiations/respond`, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ negotiationId, action, counterPrice, message })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Failed to ${action}`);
      }
      toast.success(data.message || `Negotiation ${action}ed!`);
      fetchMyNegotiations();
      fetchWorks();
    } catch (err) {
      toast.error(err.message);
      throw err;
    } finally {
      setBargainLoading(false);
    }
  };

  // Works available for acceptance (labour category, Posted status)
  const availableWorks = works.filter(w => w.status === "Posted" && w.category === "labour");
  
  // Works accepted by the current user - backend already filters by assignee_id = current user
  // For accepted/in-progress, just check they have an assignee (which is the current user per backend filter)
  const acceptedWorks = works.filter(w => 
    (w.status === "Accepted" || w.status === "In Progress") && 
    w.assignee_id
  );
  const completedWorks = works.filter(w => 
    w.status === "Completed" && 
    w.assignee_id
  );

  // Get worker list from profile
  const workerList = userProfile?.profile?.workerList || [];

  const handleAcceptClick = (work) => {
    setSelectedWork(work);
    setSelectedWorkers([]);
    setShowWorkerModal(true);
  };

  // Open manage workers modal
  const openManageWorkers = () => {
    setEditingWorkerList([...workerList]);
    setNewWorkerName("");
    setShowManageWorkersModal(true);
  };

  // Add worker to list
  const addWorker = () => {
    const name = newWorkerName.trim();
    if (!name) {
      toast.error("Please enter a worker name");
      return;
    }
    if (editingWorkerList.includes(name)) {
      toast.error("Worker already exists");
      return;
    }
    setEditingWorkerList([...editingWorkerList, name]);
    setNewWorkerName("");
  };

  // Remove worker from list
  const removeWorker = (worker) => {
    setEditingWorkerList(editingWorkerList.filter(w => w !== worker));
  };

  // Save worker list to backend
  const saveWorkerList = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("agrilink_token");
      const res = await fetch(`${API_BASE}/api/auth/workers`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ workerList: editingWorkerList })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Worker list updated!");
        setShowManageWorkersModal(false);
        fetchProfile(); // Refresh profile
      } else {
        throw new Error(data.message || "Failed to update");
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleWorker = (worker) => {
    if (selectedWorkers.includes(worker)) {
      setSelectedWorkers(selectedWorkers.filter(w => w !== worker));
    } else {
      const maxWorkers = selectedWork?.details?.numberOfLabourers || workerList.length;
      if (selectedWorkers.length < maxWorkers) {
        setSelectedWorkers([...selectedWorkers, worker]);
      }
    }
  };

  const confirmAccept = async () => {
    if (!selectedWork) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("agrilink_token");
      console.log("Accepting work:", selectedWork.id, "with workers:", selectedWorkers);
      
      const res = await fetch(`${API_BASE}/api/works/${selectedWork.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: "Accepted",
          selectedWorkers: selectedWorkers
        })
      });

      const data = await res.json();
      console.log("Accept response:", res.status, data);
      
      if (res.ok) {
        setShowWorkerModal(false);
        setSelectedWork(null);
        setSelectedWorkers([]);
        toast.success("Work accepted successfully!");
        fetchWorks();
        fetchMyNegotiations();
        // Switch to accepted tab to show the accepted work
        setActiveTab("accepted");
      } else {
        throw new Error(data.message || "Failed to accept work");
      }
    } catch (err) {
      console.error("Failed to accept work", err);
      toast.error(err.message || "Failed to accept work");
    } finally {
      setLoading(false);
    }
  };

  const renderWorkCard = (work, showAccept = false, index = 0) => (
    <motion.div 
      key={work.id} 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="glass-card p-5 hover:shadow-lg transition-shadow"
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-primary-600 dark:text-primary-400">{work.work_type}</h3>
          <VoiceListenButton work={work} size="sm" />
        </div>
        <div className="flex items-center gap-2">
          {/* Payment Status Badge */}
          {(work.status === "Accepted" || work.status === "In Progress" || work.status === "Completed") && (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              work.payment_status === "completed" 
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : work.payment_status === "escrow"
                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                : work.payment_status === "otp_sent"
                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            }`}>
              {work.payment_status === "completed" ? "Paid" : work.payment_status === "escrow" ? "In Escrow" : work.payment_status === "otp_sent" ? "Processing" : "Unpaid"}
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
        {work.location?.address && (
          <div>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary-500" />
              {work.location.address}
            </p>
            {work.location?.latitude && work.location?.longitude && (
              <button
                onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${work.location.latitude},${work.location.longitude}&travelmode=driving`, '_blank')}
                className="ml-6 mt-1 text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
              >
                <MapPin className="w-3 h-3" />
                Get Directions
              </button>
            )}
          </div>
        )}
        {work.schedule?.date && (
          <p className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary-500" />
            {work.schedule.date}
          </p>
        )}
        {work.schedule?.startTime && work.schedule?.endTime && (
          <p className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary-500" />
            {work.schedule.startTime} - {work.schedule.endTime}
          </p>
        )}
        {work.payment?.amountPerLabour && (
          <p className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-secondary-500" />
            ₹{work.payment.amountPerLabour}/labour
          </p>
        )}
        {work.details?.numberOfLabourers && (
          <p className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary-500" />
            {work.details.numberOfLabourers} labourers needed
          </p>
        )}
        {work.details?.contactNumber && (
          <p className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-primary-500" />
            {work.details.contactNumber}
          </p>
        )}
        
        {/* Voice Message */}
        {work.details?.voiceMessage && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
            <p className="flex items-center gap-2 mb-2 text-slate-700 dark:text-slate-300">
              <Mic className="w-4 h-4 text-primary-500" />
              <span className="font-medium">Voice Message:</span>
            </p>
            <audio src={work.details.voiceMessage} controls className="w-full" />
          </div>
        )}
        
        {/* Show final price for accepted works */}
        {work.price_final && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
            <p className="font-semibold text-green-600 dark:text-green-400 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Final Price: ₹{Number(work.price_final).toLocaleString()}
            </p>
            {work.price_original && Number(work.price_final) !== Number(work.price_original) && (
              <p className="text-xs text-slate-500 mt-1">
                Original: ₹{Number(work.price_original).toLocaleString()}
                {Number(work.price_final) > Number(work.price_original) ? (
                  <span className="text-red-500 ml-2">
                    (+₹{(Number(work.price_final) - Number(work.price_original)).toLocaleString()})
                  </span>
                ) : (
                  <span className="text-green-500 ml-2">
                    (-₹{(Number(work.price_original) - Number(work.price_final)).toLocaleString()})
                  </span>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Negotiation Status */}
      {showAccept && getNegotiationForWork(work.id) && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
          <NegotiationStatusBadge 
            status={getNegotiationForWork(work.id).status}
            lastOfferBy={getNegotiationForWork(work.id).last_offer_by}
            viewerRole="provider"
          />
          {getNegotiationForWork(work.id).status === "agreed" && (
            <p className="text-sm text-green-600 dark:text-green-400 mt-1">
              Agreed Price: ₹{getNegotiationForWork(work.id).current_offer_price?.toLocaleString()}
            </p>
          )}
        </div>
      )}

      {showAccept && (
        <div className="mt-4 flex gap-2">
          {/* Bargain Button */}
          {!getNegotiationForWork(work.id) || getNegotiationForWork(work.id).status === "rejected" || getNegotiationForWork(work.id).status === "expired" ? (
            <Button
              onClick={() => handleBargainClick(work)}
              variant="outline"
              className="flex-1"
              icon={MessageSquare}
            >
              Bargain
            </Button>
          ) : getNegotiationForWork(work.id)?.status === "active" ? (
            <Button
              onClick={() => handleBargainClick(work)}
              variant="outline"
              className="flex-1"
              icon={MessageSquare}
            >
              View Offer
            </Button>
          ) : null}

          {/* Accept Button */}
          <Button
            onClick={() => handleAcceptClick(work)}
            className="flex-1"
            icon={CheckCircle}
            disabled={!canAcceptWork(work) && getNegotiationForWork(work.id)?.status !== "agreed"}
          >
            {getNegotiationForWork(work.id)?.status === "agreed" ? "Accept (Agreed)" : "Accept Work"}
          </Button>
        </div>
      )}
    </motion.div>
  );

  const renderWorkerModal = () => {
    if (!showWorkerModal || !selectedWork) return null;

    const requiredWorkers = selectedWork.details?.numberOfLabourers || 1;

    return (
      <Modal
        isOpen={showWorkerModal}
        onClose={() => {
          setShowWorkerModal(false);
          setSelectedWork(null);
          setSelectedWorkers([]);
        }}
        title="Select Workers"
      >
        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Select {requiredWorkers} worker(s) for this job: <strong className="text-primary-600 dark:text-primary-400">{selectedWork.work_type}</strong>
        </p>
        <div className="flex items-center gap-2 mb-4">
          <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary-500 transition-all duration-300"
              style={{ width: `${(selectedWorkers.length / requiredWorkers) * 100}%` }}
            />
          </div>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            {selectedWorkers.length} / {requiredWorkers}
          </span>
        </div>

        {workerList.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <p className="text-slate-600 dark:text-slate-400 mb-4">No workers in your team yet.</p>
            <Button
              onClick={() => {
                setShowWorkerModal(false);
                openManageWorkers();
              }}
              icon={UserPlus}
            >
              Add Workers
            </Button>
          </div>
        ) : (
          <div className="grid gap-2 mb-6 max-h-64 overflow-y-auto">
            {workerList.map((worker, index) => (
              <motion.button
                key={index}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => toggleWorker(worker)}
                className={`p-4 rounded-xl text-left transition-all flex items-center gap-3 ${
                  selectedWorkers.includes(worker)
                    ? "bg-primary-500 text-white shadow-lg"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  selectedWorkers.includes(worker)
                    ? "border-white bg-white/20"
                    : "border-slate-300 dark:border-slate-600"
                }`}>
                  {selectedWorkers.includes(worker) && (
                    <CheckCircle className="w-4 h-4" />
                  )}
                </div>
                <span className="font-medium">{worker}</span>
              </motion.button>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <Button
            variant="ghost"
            onClick={() => {
              setShowWorkerModal(false);
              setSelectedWork(null);
              setSelectedWorkers([]);
            }}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={confirmAccept}
            disabled={workerList.length > 0 && selectedWorkers.length === 0}
            loading={loading}
            className="flex-1"
          >
            {workerList.length > 0 && selectedWorkers.length === 0 
              ? "Select Workers First" 
              : "Confirm Accept"}
          </Button>
        </div>
      </Modal>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case "current":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">Available Labour Works</h2>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              </div>
            ) : availableWorks.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-400">No labour works available at the moment.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {availableWorks.map((work, i) => renderWorkCard(work, true, i))}
              </div>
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
            <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">Accepted Works</h2>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              </div>
            ) : acceptedWorks.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-400">No accepted works yet.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {acceptedWorks.map((work, i) => renderWorkCard(work, false, i))}
              </div>
            )}
          </motion.div>
        );
      case "negotiations":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">My Negotiations</h2>
            {myNegotiations.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-400">No negotiations yet. Start bargaining on available works!</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {myNegotiations.map((neg, i) => (
                  <motion.div
                    key={neg.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="glass-card p-5 hover:shadow-lg transition-shadow"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-lg font-semibold text-primary-600 dark:text-primary-400">{neg.work_type}</h3>
                      <NegotiationStatusBadge 
                        status={neg.status}
                        lastOfferBy={neg.last_offer_by}
                        viewerRole="provider"
                      />
                    </div>
                    <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                      <p className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary-500" />
                        Farmer: {neg.farmer_name}
                      </p>
                      <p className="flex items-center gap-2">
                        <IndianRupee className="w-4 h-4 text-slate-500" />
                        Original: ₹{neg.original_price?.toLocaleString()}
                      </p>
                      <p className="flex items-center gap-2">
                        <IndianRupee className="w-4 h-4 text-secondary-500" />
                        Current Offer: ₹{neg.current_offer_price?.toLocaleString()}
                      </p>
                      <p className="text-xs text-slate-400">
                        Round {neg.round_count}/3 • Last: {neg.last_offer_by}
                      </p>
                    </div>
                    {neg.status === "active" && neg.last_offer_by === "farmer" && (
                      <Button
                        onClick={() => {
                          const work = works.find(w => String(w.id) === String(neg.work_id));
                          if (work) handleBargainClick(work);
                        }}
                        variant="outline"
                        className="mt-4 w-full"
                        icon={MessageSquare}
                      >
                        Respond to Offer
                      </Button>
                    )}
                    {neg.status === "agreed" && (
                      <Button
                        onClick={() => {
                          const work = works.find(w => String(w.id) === String(neg.work_id));
                          if (work) handleAcceptClick(work);
                        }}
                        className="mt-4 w-full"
                        icon={CheckCircle}
                      >
                        Accept Work
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        );
      case "payments":
        const allMyWorks = works.filter(w => w.assignee_id);
        const totalEarned = paymentHistory.reduce((sum, t) => sum + Number(t.amount || 0), 0);
        const paidWorks = allMyWorks.filter(w => w.payment_status === "completed");
        const escrowWorks = allMyWorks.filter(w => w.payment_status === "escrow" || w.payment_status === "otp_sent");
        const unpaidWorks = allMyWorks.filter(w => !w.payment_status || w.payment_status === "unpaid");
        
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="glass-card p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">Total Earned</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">₹{totalEarned.toLocaleString()}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">Payments Received</p>
                <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">{paidWorks.length}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">Pending</p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{unpaidWorks.length}</p>
              </div>
            </div>

            {/* Payment History */}
            <div className="glass-card p-6">
              <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400 mb-6">Payment History</h2>
              {paymentHistory.length === 0 ? (
                <div className="text-center py-12">
                  <Banknote className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">No payments received yet.</p>
                  <p className="text-sm text-slate-500 mt-2">Complete works to receive payments from farmers.</p>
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
                          <Banknote className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {transaction.work_type || `Work #${transaction.work_id}`}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            From: {transaction.farmer_name || 'Farmer'} • {new Date(transaction.payment_date || transaction.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600 dark:text-green-400">
                          +₹{Number(transaction.amount).toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">{transaction.payment_method}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Pending Payments */}
            {unpaidWorks.length > 0 && (
              <div className="glass-card p-6">
                <h3 className="text-xl font-display text-amber-600 dark:text-amber-400 mb-4">Awaiting Payment</h3>
                <div className="space-y-3">
                  {unpaidWorks.map((work) => (
                    <div key={work.id} className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{work.work_type}</p>
                        <p className="text-sm text-slate-500">{work.schedule?.date || 'No date'}</p>
                      </div>
                      <p className="font-bold text-amber-600 dark:text-amber-400">
                        ₹{(work.price_final || work.price_original || 0).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        );
      case "reviews":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Rating Summary */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-display text-primary-600 dark:text-primary-400">My Reviews</h2>
                <RatingBadge averageRating={myRating.average_rating} totalReviews={myRating.total_reviews} size="lg" />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl">
                  <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                    {myRating.average_rating > 0 ? myRating.average_rating.toFixed(1) : "—"}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Average Rating</p>
                  <div className="flex justify-center mt-2">
                    <StarRating rating={myRating.average_rating} readonly size="sm" showValue={false} />
                  </div>
                </div>
                <div className="text-center p-4 bg-primary-50 dark:bg-primary-900/20 rounded-2xl">
                  <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">{myRating.total_reviews}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Total Reviews</p>
                </div>
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">{completedWorks.length}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Jobs Completed</p>
                </div>
              </div>
            </div>

            {/* Review List */}
            <div className="glass-card p-6">
              <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">Review History</h3>
              {myReviews.length === 0 ? (
                <div className="text-center py-12">
                  <Star className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">No reviews yet.</p>
                  <p className="text-sm text-slate-500 mt-2">Complete more works to receive reviews from farmers.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myReviews.map((review) => (
                    <motion.div
                      key={review.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-2xl"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">{review.reviewer_name}</p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {review.work_type} • {new Date(review.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <StarRating rating={review.rating} readonly size="sm" showValue={false} />
                      </div>
                      {review.comment && (
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 italic">
                          "{review.comment}"
                        </p>
                      )}
                    </motion.div>
                  ))}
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
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h1 className="text-3xl font-display text-primary-600 dark:text-primary-400">Today's Assignments</h1>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">Pick workers, accept jobs, and report progress.</p>
                </div>
                <div className="flex items-center gap-2">
                  <RatingBadge averageRating={myRating.average_rating} totalReviews={myRating.total_reviews} size="md" />
                </div>
              </div>
            </header>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard title="Available Jobs" value={String(availableWorks.length).padStart(2, "0")} hint="Ready to accept" />
              <StatCard title="Active Jobs" value={String(acceptedWorks.length).padStart(2, "0")} hint="In progress" />
              <StatCard title="Team Size" value={String(userProfile?.team_size || 0).padStart(2, "0")} hint="Workers available" />
            </div>
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <h2 className="text-xl font-semibold text-primary-600 dark:text-primary-400">Team Actions</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  onClick={() => setActiveTab("current")}
                  icon={Briefcase}
                >
                  View Available Works
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setActiveTab("accepted")}
                  icon={CheckCircle}
                >
                  View Accepted Works
                </Button>
                <Button
                  variant="ghost"
                  onClick={openManageWorkers}
                  icon={UserPlus}
                >
                  Manage Workers ({workerList.length})
                </Button>
              </div>
            </motion.div>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-green-50 to-lime-50 dark:from-slate-900 dark:to-slate-800 relative overflow-hidden">
      {/* Enhanced Farm Pattern Background */}
      <div className="absolute inset-0 opacity-[0.08] dark:opacity-[0.04] pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 60px, rgba(85, 139, 47, 0.15) 60px, rgba(85, 139, 47, 0.15) 61px)`
        }} />
      </div>
      
      {/* Floating farm elements for dashboard */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-[0.12] dark:opacity-[0.06]">
        <div className="absolute top-20 right-10 text-5xl animate-sway">🌾</div>
        <div className="absolute top-40 left-20 text-4xl animate-float" style={{animationDelay: '1s'}}>🌱</div>
        <div className="absolute bottom-40 right-1/4 text-5xl animate-sway" style={{animationDelay: '2s'}}>👨‍🌾</div>
        <div className="absolute top-1/2 right-10 text-4xl animate-float" style={{animationDelay: '0.5s'}}>🌻</div>
        <div className="absolute bottom-20 left-10 text-3xl animate-sway" style={{animationDelay: '1.5s'}}>🌽</div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 relative z-10">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Sidebar title="Labour Team" items={items} activeLabel={
            activeTab === "overview" ? "Overview" :
            activeTab === "current" ? "Current Works" :
            "Accepted Works"
          } />
          <main className="min-h-[calc(100vh-8rem)]">
            <AnimatePresence mode="wait">
              {renderContent()}
            </AnimatePresence>
          </main>
        </div>
      </div>
      <MobileNav items={items} activeLabel={
        activeTab === "overview" ? "Overview" :
        activeTab === "current" ? "Current Works" :
        "Accepted Works"
      } />
      {renderWorkerModal()}

      {/* Manage Workers Modal */}
      <Modal
        isOpen={showManageWorkersModal}
        onClose={() => setShowManageWorkersModal(false)}
        title="Manage Team Workers"
      >
        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Add or remove workers from your team. You can assign these workers to jobs.
        </p>
        
        {/* Add Worker Input */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Enter worker name"
            value={newWorkerName}
            onChange={(e) => setNewWorkerName(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addWorker()}
            className="flex-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <Button onClick={addWorker} icon={UserPlus}>
            Add
          </Button>
        </div>

        {/* Worker List */}
        {editingWorkerList.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 dark:bg-slate-800 rounded-xl">
            <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <p className="text-slate-600 dark:text-slate-400">No workers yet. Add your first worker above.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
            {editingWorkerList.map((worker, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                    <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                      {worker.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{worker}</span>
                </div>
                <button
                  onClick={() => removeWorker(worker)}
                  className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
          <Button
            variant="ghost"
            onClick={() => setShowManageWorkersModal(false)}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={saveWorkerList}
            loading={loading}
            className="flex-1"
          >
            Save Workers
          </Button>
        </div>
      </Modal>

      {/* Bargain Modal */}
      <BargainModal
        isOpen={showBargainModal}
        onClose={() => {
          setShowBargainModal(false);
          setBargainWork(null);
        }}
        work={bargainWork}
        existingNegotiation={bargainWork ? getNegotiationForWork(bargainWork.id) : null}
        onSubmit={handleBargainSubmit}
        onRespond={handleBargainRespond}
        isLoading={bargainLoading}
      />
    </div>
  );
}




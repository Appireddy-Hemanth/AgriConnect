import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Wheat,
  Tractor,
  Briefcase,
  CreditCard,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Search,
  Filter,
  Download,
  MoreVertical,
  Ban,
  Trash2,
  Eye,
  X,
  AlertTriangle,
  Calendar,
  MapPin,
  Clock,
  RefreshCw
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import AdminSidebar, { AdminMobileNav } from "../components/AdminSidebar";
import { Button, Modal } from "../components/ui";
import { useToast } from "../components/ui/Toast";

const API_BASE = import.meta.env.VITE_API_BASE;

// Animated counter hook
function useAnimatedCounter(end, duration = 1000) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime;
    let animationFrame;

    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setCount(Math.floor(progress * end));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration]);

  return count;
}

// Stat Card Component
function AdminStatCard({ title, value, icon: Icon, trend, trendUp, color = "indigo" }) {
  const animatedValue = useAnimatedCounter(typeof value === "number" ? value : 0);
  const displayValue = typeof value === "number" ? animatedValue : value;

  const colorClasses = {
    indigo: "from-indigo-500 to-indigo-600",
    cyan: "from-cyan-500 to-cyan-600",
    emerald: "from-emerald-500 to-emerald-600",
    amber: "from-amber-500 to-amber-600",
    rose: "from-rose-500 to-rose-600",
    violet: "from-violet-500 to-violet-600"
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0, 0, 0, 0.15)" }}
      className="relative bg-white rounded-2xl shadow-lg p-6 overflow-hidden transition-all duration-300"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">
            {title}
          </p>
          <h3 className="text-3xl font-bold text-gray-900 mt-2 font-display">
            {displayValue.toLocaleString()}
          </h3>
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${trendUp ? "text-emerald-500" : "text-rose-500"}`}>
              {trendUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{trend}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      {/* Decorative gradient */}
      <div className={`absolute -right-8 -bottom-8 w-32 h-32 bg-gradient-to-br ${colorClasses[color]} opacity-10 rounded-full blur-2xl`} />
    </motion.div>
  );
}

// Data Table Component
function DataTable({ columns, data, loading, onRowAction, actions = [] }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No data available
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                {col.label}
              </th>
            ))}
            {actions.length > 0 && (
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data.map((row, idx) => (
            <motion.tr
              key={row.id || idx}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: idx * 0.05 }}
              className="hover:bg-gray-50 transition-colors"
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-4 text-sm text-gray-700">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
              {actions.length > 0 && (
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {actions.map((action) => (
                      <motion.button
                        key={action.label}
                        onClick={() => onRowAction(action.action, row)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className={`p-2 rounded-lg transition-colors ${action.className}`}
                        title={action.label}
                      >
                        <action.icon className="w-4 h-4" />
                      </motion.button>
                    ))}
                  </div>
                </td>
              )}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Status Badge Component
function StatusBadge({ status }) {
  const statusStyles = {
    Posted: "bg-yellow-100 text-yellow-700",
    Current: "bg-yellow-100 text-yellow-700",
    Accepted: "bg-blue-100 text-blue-700",
    "In Progress": "bg-blue-100 text-blue-700",
    Completed: "bg-emerald-100 text-emerald-700",
    Cancelled: "bg-red-100 text-red-700",
    pending: "bg-yellow-100 text-yellow-700",
    completed: "bg-emerald-100 text-emerald-700",
    failed: "bg-red-100 text-red-700",
    open: "bg-yellow-100 text-yellow-700",
    resolved: "bg-emerald-100 text-emerald-700",
    blocked: "bg-red-100 text-red-700",
    active: "bg-emerald-100 text-emerald-700",
    unpaid: "bg-slate-100 text-slate-600",
    escrow: "bg-amber-100 text-amber-700",
    otp_sent: "bg-blue-100 text-blue-700",
    not_reviewed: "bg-slate-100 text-slate-600",
    reviewed: "bg-emerald-100 text-emerald-700"
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusStyles[status] || "bg-gray-100 text-gray-700"}`}>
      {status}
    </span>
  );
}

// Chart colors
const CHART_COLORS = ["#6366f1", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState({
    totalFarmers: 0,
    totalLabourTeams: 0,
    totalMachineOwners: 0,
    totalWorks: 0,
    totalTransactions: 0,
    completedWorks: 0
  });
  const [chartData, setChartData] = useState({
    workGrowth: [],
    transactionRevenue: [],
    userGrowth: [],
    districtActivity: []
  });
  const [users, setUsers] = useState([]);
  const [works, setWorks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalType, setModalType] = useState(null);
  const toast = useToast();

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("agrilink_token")}`,
    "Content-Type": "application/json"
  });

  // Fetch dashboard stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/stats`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Failed to fetch stats:", err);
    }
  }, []);

  // Fetch chart data
  const fetchChartData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/chart-data`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setChartData(data);
      }
    } catch (err) {
      console.error("Failed to fetch chart data:", err);
    }
  }, []);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters).toString();
      const res = await fetch(`${API_BASE}/api/admin/users?${params}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Fetch works
  const fetchWorks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters).toString();
      const res = await fetch(`${API_BASE}/api/admin/works?${params}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setWorks(data.works || []);
      }
    } catch (err) {
      console.error("Failed to fetch works:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Fetch transactions
  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters).toString();
      const res = await fetch(`${API_BASE}/api/admin/transactions?${params}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Fetch complaints
  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters).toString();
      const res = await fetch(`${API_BASE}/api/admin/complaints?${params}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setComplaints(data.complaints || []);
      }
    } catch (err) {
      console.error("Failed to fetch complaints:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Block/Unblock user
  const handleBlockUser = async (user) => {
    const isBlocked = user.is_blocked;
    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${user.id}/block`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ blocked: !isBlocked })
      });
      if (res.ok) {
        toast.success(isBlocked ? "User unblocked" : "User blocked");
        fetchUsers();
      }
    } catch (err) {
      toast.error("Failed to update user status");
    }
    setModalType(null);
  };

  // Delete user
  const handleDeleteUser = async (user) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${user.id}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("User deleted successfully");
        fetchUsers();
      } else {
        toast.error(data.message || "Failed to delete user");
      }
    } catch (err) {
      toast.error("Failed to delete user");
    }
    setModalType(null);
  };

  // Resolve complaint
  const handleResolveComplaint = async (complaint, notes) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: "resolved", admin_notes: notes })
      });
      if (res.ok) {
        toast.success("Complaint resolved");
        fetchComplaints();
      }
    } catch (err) {
      toast.error("Failed to resolve complaint");
    }
    setModalType(null);
  };

  // Export to CSV
  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map(row => 
      Object.values(row).map(v => 
        typeof v === "object" ? JSON.stringify(v) : v
      ).join(",")
    );
    const csv = [headers, ...rows].join("\n");
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported successfully");
  };

  // Load data based on active tab
  useEffect(() => {
    if (activeTab === "overview") {
      fetchStats();
      fetchChartData();
    } else if (activeTab === "users") {
      fetchUsers();
    } else if (activeTab === "works") {
      fetchWorks();
    } else if (activeTab === "transactions") {
      fetchTransactions();
    } else if (activeTab === "complaints") {
      fetchComplaints();
    }
  }, [activeTab, fetchStats, fetchChartData, fetchUsers, fetchWorks, fetchTransactions, fetchComplaints]);

  // Render Overview Section
  const renderOverview = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-gray-500 mt-1">Monitor platform activity and analytics</p>
        </div>
        <Button
          variant="ghost"
          icon={RefreshCw}
          onClick={() => { fetchStats(); fetchChartData(); }}
        >
          Refresh
        </Button>
      </header>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AdminStatCard
          title="Total Farmers"
          value={stats.totalFarmers}
          icon={Wheat}
          trend="+12% this month"
          trendUp
          color="emerald"
        />
        <AdminStatCard
          title="Labour Teams"
          value={stats.totalLabourTeams}
          icon={Users}
          trend="+8% this month"
          trendUp
          color="cyan"
        />
        <AdminStatCard
          title="Machine Owners"
          value={stats.totalMachineOwners}
          icon={Tractor}
          trend="+5% this month"
          trendUp
          color="violet"
        />
        <AdminStatCard
          title="Total Works"
          value={stats.totalWorks}
          icon={Briefcase}
          trend="+25 this week"
          trendUp
          color="indigo"
        />
        <AdminStatCard
          title="Transactions (₹)"
          value={stats.totalTransactions}
          icon={CreditCard}
          color="amber"
        />
        <AdminStatCard
          title="Completed Works"
          value={stats.completedWorks}
          icon={CheckCircle}
          color="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Work Growth Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Work Growth</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData.workGrowth}>
              <defs>
                <linearGradient id="colorWork" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 12 }} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "none",
                  borderRadius: "12px",
                  boxShadow: "0 10px 40px rgba(0,0,0,0.1)"
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#6366f1"
                strokeWidth={3}
                fill="url(#colorWork)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* User Distribution Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">User Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData.userGrowth}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="count"
                nameKey="role"
                label={({ role, percent }) => `${role} ${(percent * 100).toFixed(0)}%`}
              >
                {chartData.userGrowth.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Transaction Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData.transactionRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 12 }} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "none",
                  borderRadius: "12px",
                  boxShadow: "0 10px 40px rgba(0,0,0,0.1)"
                }}
              />
              <Bar dataKey="total" fill="#06b6d4" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* District Activity Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">District-wise Activity</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData.districtActivity} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fill: "#6b7280", fontSize: 12 }} />
              <YAxis dataKey="district" type="category" tick={{ fill: "#6b7280", fontSize: 12 }} width={100} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "none",
                  borderRadius: "12px",
                  boxShadow: "0 10px 40px rgba(0,0,0,0.1)"
                }}
              />
              <Bar dataKey="count" fill="#10b981" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </motion.div>
  );

  // Render Users Section
  const renderUsers = () => {
    const userColumns = [
      {
        key: "full_name",
        label: "User",
        render: (val, row) => (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white font-semibold">
              {val?.charAt(0)?.toUpperCase() || "?"}
            </div>
            <div>
              <p className="font-medium text-gray-900">{val}</p>
              <p className="text-xs text-gray-500">@{row.username}</p>
            </div>
          </div>
        )
      },
      {
        key: "role",
        label: "Role",
        render: (val) => (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 capitalize">
            {val}
          </span>
        )
      },
      { key: "phone", label: "Phone" },
      { key: "district", label: "District" },
      {
        key: "is_blocked",
        label: "Status",
        render: (val) => <StatusBadge status={val ? "blocked" : "active"} />
      },
      {
        key: "created_at",
        label: "Joined",
        render: (val) => new Date(val).toLocaleDateString()
      }
    ];

    const userActions = [
      { label: "View", icon: Eye, action: "view", className: "text-gray-500 hover:bg-gray-100" },
      { label: "Block", icon: Ban, action: "block", className: "text-amber-500 hover:bg-amber-50" },
      { label: "Delete", icon: Trash2, action: "delete", className: "text-red-500 hover:bg-red-50" }
    ];

    const handleUserAction = (action, user) => {
      setSelectedItem(user);
      if (action === "view") {
        setModalType("viewUser");
      } else if (action === "block") {
        setModalType("blockUser");
      } else if (action === "delete") {
        setModalType("deleteUser");
      }
    };

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">Users Management</h1>
            <p className="text-gray-500 mt-1">Manage all platform users</p>
          </div>
          <Button variant="ghost" icon={Download} onClick={() => exportToCSV(users, "users")}>
            Export CSV
          </Button>
        </header>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
                />
              </div>
            </div>
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, role: e.target.value }))}
            >
              <option value="">All Roles</option>
              <option value="farmer">Farmers</option>
              <option value="labour">Labour Teams</option>
              <option value="machine">Machine Owners</option>
            </select>
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <DataTable
            columns={userColumns}
            data={users}
            loading={loading}
            actions={userActions}
            onRowAction={handleUserAction}
          />
        </div>
      </motion.div>
    );
  };

  // Render Works Section
  const renderWorks = () => {
    const workColumns = [
      { key: "id", label: "ID", render: (val) => `#${val}` },
      { key: "farmer_name", label: "Farmer" },
      { key: "category", label: "Category", render: (val) => <span className="capitalize">{val}</span> },
      { key: "work_type", label: "Type" },
      {
        key: "location",
        label: "Location",
        render: (val) => val?.address || val?.district || "—"
      },
      {
        key: "status",
        label: "Status",
        render: (val) => <StatusBadge status={val} />
      },
      {
        key: "created_at",
        label: "Posted",
        render: (val) => new Date(val).toLocaleDateString()
      }
    ];

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">Works Monitoring</h1>
            <p className="text-gray-500 mt-1">Track all work activities</p>
          </div>
          <Button variant="ghost" icon={Download} onClick={() => exportToCSV(works, "works")}>
            Export CSV
          </Button>
        </header>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="flex flex-wrap gap-4">
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
            >
              <option value="">All Status</option>
              <option value="Posted">Posted</option>
              <option value="Accepted">Accepted</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, category: e.target.value }))}
            >
              <option value="">All Categories</option>
              <option value="labour">Labour</option>
              <option value="machine">Machine</option>
            </select>
            <input
              type="text"
              placeholder="Filter by district..."
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, district: e.target.value }))}
            />
            <input
              type="date"
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <DataTable columns={workColumns} data={works} loading={loading} />
        </div>
      </motion.div>
    );
  };

  // Render Transactions Section
  const renderTransactions = () => {
    const txColumns = [
      { key: "id", label: "Txn ID", render: (val) => `TXN-${String(val).padStart(6, "0")}` },
      { key: "farmer_name", label: "Farmer" },
      { key: "provider_name", label: "Provider" },
      { key: "work_type", label: "Work Type" },
      {
        key: "amount",
        label: "Amount",
        render: (val) => `₹${Number(val).toLocaleString()}`
      },
      {
        key: "status",
        label: "Status",
        render: (val) => <StatusBadge status={val} />
      },
      {
        key: "created_at",
        label: "Date",
        render: (val) => new Date(val).toLocaleDateString()
      }
    ];

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">Transactions</h1>
            <p className="text-gray-500 mt-1">Monitor all platform transactions</p>
          </div>
          <Button variant="ghost" icon={Download} onClick={() => exportToCSV(transactions, "transactions")}>
            Export CSV
          </Button>
        </header>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="flex flex-wrap gap-4">
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, role: e.target.value }))}
            >
              <option value="">All Providers</option>
              <option value="labour">Labour</option>
              <option value="machine">Machine</option>
            </select>
            <input
              type="date"
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
            />
            <input
              type="date"
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, dateTo: e.target.value }))}
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <DataTable columns={txColumns} data={transactions} loading={loading} />
        </div>
      </motion.div>
    );
  };

  // Render Complaints Section
  const renderComplaints = () => {
    const complaintColumns = [
      { key: "id", label: "ID", render: (val) => `#${val}` },
      { key: "user_name", label: "User" },
      { key: "user_role", label: "Role", render: (val) => <span className="capitalize">{val}</span> },
      { key: "subject", label: "Subject" },
      {
        key: "status",
        label: "Status",
        render: (val) => <StatusBadge status={val} />
      },
      {
        key: "created_at",
        label: "Filed",
        render: (val) => new Date(val).toLocaleDateString()
      }
    ];

    const complaintActions = [
      { label: "View", icon: Eye, action: "view", className: "text-gray-500 hover:bg-gray-100" },
      { label: "Resolve", icon: CheckCircle, action: "resolve", className: "text-emerald-500 hover:bg-emerald-50" }
    ];

    const handleComplaintAction = (action, complaint) => {
      setSelectedItem(complaint);
      if (action === "view") {
        setModalType("viewComplaint");
      } else if (action === "resolve") {
        setModalType("resolveComplaint");
      }
    };

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">Complaints & Reports</h1>
            <p className="text-gray-500 mt-1">Handle user complaints</p>
          </div>
        </header>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="flex flex-wrap gap-4">
            <select
              className="px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <DataTable
            columns={complaintColumns}
            data={complaints}
            loading={loading}
            actions={complaintActions}
            onRowAction={handleComplaintAction}
          />
        </div>
      </motion.div>
    );
  };

  // Render Reports/Activity Section
  const renderReports = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <header>
        <h1 className="text-3xl font-display font-bold text-gray-900">Reports</h1>
        <p className="text-gray-500 mt-1">Generate and download platform reports</p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { title: "Users Report", desc: "All users with details", data: users, filename: "users" },
          { title: "Works Report", desc: "All work activities", data: works, filename: "works" },
          { title: "Transactions Report", desc: "Financial transactions", data: transactions, filename: "transactions" }
        ].map((report) => (
          <motion.div
            key={report.title}
            whileHover={{ y: -5 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900">{report.title}</h3>
            <p className="text-gray-500 text-sm mt-1">{report.desc}</p>
            <Button
              variant="outline"
              icon={Download}
              className="mt-4"
              onClick={() => exportToCSV(report.data, report.filename)}
            >
              Download CSV
            </Button>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );

  // Render content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return renderOverview();
      case "users":
        return renderUsers();
      case "works":
        return renderWorks();
      case "transactions":
        return renderTransactions();
      case "complaints":
        return renderComplaints();
      case "reports":
      case "activity":
        return renderReports();
      default:
        return renderOverview();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
          <main className="min-h-[calc(100vh-8rem)]">
            <AnimatePresence mode="wait">{renderContent()}</AnimatePresence>
          </main>
        </div>
      </div>
      <AdminMobileNav activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Confirmation Modals */}
      <Modal
        isOpen={modalType === "blockUser"}
        onClose={() => setModalType(null)}
        title={selectedItem?.is_blocked ? "Unblock User" : "Block User"}
        size="sm"
      >
        <div className="p-6">
          <p className="text-gray-600">
            Are you sure you want to {selectedItem?.is_blocked ? "unblock" : "block"}{" "}
            <strong>{selectedItem?.full_name}</strong>?
          </p>
          <div className="flex gap-3 mt-6">
            <Button variant="ghost" onClick={() => setModalType(null)}>
              Cancel
            </Button>
            <Button
              variant={selectedItem?.is_blocked ? "primary" : "danger"}
              onClick={() => handleBlockUser(selectedItem)}
            >
              {selectedItem?.is_blocked ? "Unblock" : "Block"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={modalType === "deleteUser"}
        onClose={() => setModalType(null)}
        title="Delete User"
        size="sm"
      >
        <div className="p-6">
          <div className="flex items-center gap-3 text-red-500 mb-4">
            <AlertTriangle className="w-6 h-6" />
            <span className="font-semibold">This action cannot be undone</span>
          </div>
          <p className="text-gray-600">
            Are you sure you want to permanently delete{" "}
            <strong>{selectedItem?.full_name}</strong> and all their data?
          </p>
          <div className="flex gap-3 mt-6">
            <Button variant="ghost" onClick={() => setModalType(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => handleDeleteUser(selectedItem)}>
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={modalType === "viewUser"}
        onClose={() => setModalType(null)}
        title="User Details"
        size="md"
      >
        <div className="p-6 space-y-4">
          {selectedItem && (
            <>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white text-2xl font-bold">
                  {selectedItem.full_name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{selectedItem.full_name}</h3>
                  <p className="text-gray-500">@{selectedItem.username}</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 mt-4">
                <div><span className="text-gray-500">Role:</span> <span className="capitalize font-medium">{selectedItem.role}</span></div>
                <div><span className="text-gray-500">Phone:</span> <span className="font-medium">{selectedItem.phone || "—"}</span></div>
                <div><span className="text-gray-500">Village:</span> <span className="font-medium">{selectedItem.village || "—"}</span></div>
                <div><span className="text-gray-500">District:</span> <span className="font-medium">{selectedItem.district || "—"}</span></div>
                <div><span className="text-gray-500">Status:</span> <StatusBadge status={selectedItem.is_blocked ? "blocked" : "active"} /></div>
                <div><span className="text-gray-500">Joined:</span> <span className="font-medium">{new Date(selectedItem.created_at).toLocaleDateString()}</span></div>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={modalType === "viewComplaint"}
        onClose={() => setModalType(null)}
        title="Complaint Details"
        size="md"
      >
        <div className="p-6 space-y-4">
          {selectedItem && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">{selectedItem.subject}</h3>
                <StatusBadge status={selectedItem.status} />
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-gray-700">{selectedItem.description}</p>
              </div>
              <div className="grid gap-2 text-sm">
                <div><span className="text-gray-500">Filed by:</span> <span className="font-medium">{selectedItem.user_name}</span></div>
                <div><span className="text-gray-500">Role:</span> <span className="capitalize font-medium">{selectedItem.user_role}</span></div>
                <div><span className="text-gray-500">Date:</span> <span className="font-medium">{new Date(selectedItem.created_at).toLocaleString()}</span></div>
              </div>
              {selectedItem.admin_notes && (
                <div className="border-t pt-4 mt-4">
                  <p className="text-sm text-gray-500">Admin Notes:</p>
                  <p className="text-gray-700">{selectedItem.admin_notes}</p>
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={modalType === "resolveComplaint"}
        onClose={() => setModalType(null)}
        title="Resolve Complaint"
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const notes = e.target.notes.value;
            handleResolveComplaint(selectedItem, notes);
          }}
          className="p-6 space-y-4"
        >
          <p className="text-gray-600">Add notes about how this complaint was resolved:</p>
          <textarea
            name="notes"
            rows={4}
            className="w-full rounded-xl border border-gray-200 p-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder="Resolution notes..."
          />
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={() => setModalType(null)}>
              Cancel
            </Button>
            <Button type="submit" icon={CheckCircle}>
              Mark Resolved
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

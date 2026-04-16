import { motion } from "framer-motion";
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Timer,
  MessageCircle
} from "lucide-react";

const statusStyles = {
  none: {
    bg: "bg-gray-100 dark:bg-gray-700",
    text: "text-gray-600 dark:text-gray-400",
    icon: null,
    label: "No Negotiation"
  },
  active: {
    bg: "bg-yellow-100 dark:bg-yellow-900/30",
    text: "text-yellow-700 dark:text-yellow-400",
    icon: MessageCircle,
    label: "Negotiating"
  },
  agreed: {
    bg: "bg-green-100 dark:bg-green-900/30",
    text: "text-green-700 dark:text-green-400",
    icon: CheckCircle,
    label: "Price Agreed"
  },
  rejected: {
    bg: "bg-red-100 dark:bg-red-900/30",
    text: "text-red-700 dark:text-red-400",
    icon: XCircle,
    label: "Rejected"
  },
  expired: {
    bg: "bg-gray-100 dark:bg-gray-600",
    text: "text-gray-600 dark:text-gray-300",
    icon: Timer,
    label: "Expired"
  },
  waiting_farmer: {
    bg: "bg-blue-100 dark:bg-blue-900/30",
    text: "text-blue-700 dark:text-blue-400",
    icon: Clock,
    label: "Waiting for Farmer"
  },
  waiting_provider: {
    bg: "bg-purple-100 dark:bg-purple-900/30",
    text: "text-purple-700 dark:text-purple-400",
    icon: AlertCircle,
    label: "Your Turn"
  }
};

export default function NegotiationStatusBadge({ 
  status, 
  lastOfferBy, 
  viewerRole = "provider",
  size = "sm",
  showIcon = true,
  animated = true 
}) {
  // Determine the display status
  let displayStatus = status || "none";
  
  if (status === "active" && lastOfferBy) {
    if (viewerRole === "farmer") {
      displayStatus = lastOfferBy === "provider" ? "waiting_farmer" : "waiting_provider";
    } else {
      displayStatus = lastOfferBy === "farmer" ? "waiting_provider" : "waiting_farmer";
    }
  }

  const style = statusStyles[displayStatus] || statusStyles.none;
  const Icon = style.icon;

  const sizeClasses = {
    xs: "px-2 py-0.5 text-xs",
    sm: "px-3 py-1 text-sm",
    md: "px-4 py-1.5 text-base"
  };

  const iconSizes = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5"
  };

  const Component = animated ? motion.span : "span";
  const animationProps = animated ? {
    initial: { scale: 0.9, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { type: "spring", damping: 20, stiffness: 300 }
  } : {};

  return (
    <Component
      {...animationProps}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${style.bg} ${style.text} ${sizeClasses[size]}`}
    >
      {showIcon && Icon && <Icon className={iconSizes[size]} />}
      {style.label}
    </Component>
  );
}

// Helper component for price display with final price indication
export function PriceDisplay({ 
  originalPrice, 
  finalPrice, 
  negotiationStatus,
  size = "md" 
}) {
  const hasAgreedPrice = negotiationStatus === "agreed" && finalPrice;
  
  const sizeClasses = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl"
  };

  return (
    <div className="space-y-1">
      {hasAgreedPrice ? (
        <>
          <div className="flex items-center gap-2">
            <span className={`font-bold text-green-600 dark:text-green-400 ${sizeClasses[size]}`}>
              ₹{finalPrice.toLocaleString()}
            </span>
            <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs rounded-full font-medium">
              Final Price
            </span>
          </div>
          <div className="text-sm text-gray-400 line-through">
            ₹{originalPrice.toLocaleString()}
          </div>
        </>
      ) : (
        <span className={`font-bold text-gray-800 dark:text-white ${sizeClasses[size]}`}>
          ₹{originalPrice.toLocaleString()}
        </span>
      )}
    </div>
  );
}

// Helper component for round counter
export function NegotiationRoundCounter({ 
  currentRound, 
  maxRounds = 3,
  size = "sm"
}) {
  const remaining = maxRounds - currentRound;
  
  return (
    <div className={`flex items-center gap-1.5 ${
      remaining <= 1 
        ? "text-red-500 dark:text-red-400" 
        : "text-gray-500 dark:text-gray-400"
    } ${size === "sm" ? "text-xs" : "text-sm"}`}>
      <Clock className={size === "sm" ? "w-3 h-3" : "w-4 h-4"} />
      <span>Round {currentRound}/{maxRounds}</span>
      {remaining === 1 && (
        <span className="text-red-500 font-medium">(Last!)</span>
      )}
    </div>
  );
}

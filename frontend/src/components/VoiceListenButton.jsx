import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Volume2, VolumeX, Globe } from "lucide-react";
import useTextToSpeech from "../hooks/useTextToSpeech";

const VOICE_LANGUAGES = [
  { code: "en", label: "EN", flag: "🇬🇧" },
  { code: "hi", label: "हि", flag: "🇮🇳" },
  { code: "te", label: "తె", flag: "🇮🇳" },
];

/**
 * Generates structured speech text from a work object
 */
function generateWorkSpeech(work, language = "en") {
  if (!work) return "";

  const isLabour = work.category === "labour";

  if (language === "hi") {
    const parts = [];
    parts.push("नया काम उपलब्ध है।");
    if (work.work_type) parts.push(`काम का प्रकार: ${work.work_type}।`);
    if (work.location?.address) parts.push(`स्थान: ${work.location.address}।`);
    if (isLabour) {
      if (work.details?.numberOfLabourers) parts.push(`${work.details.numberOfLabourers} मजदूर चाहिए।`);
      if (work.payment?.amountPerLabour) parts.push(`प्रति मजदूर ${work.payment.amountPerLabour} रुपये।`);
    } else {
      if (work.details?.acres) parts.push(`${work.details.acres} एकड़।`);
      if (work.payment?.amountPerAcre) parts.push(`प्रति एकड़ ${work.payment.amountPerAcre} रुपये।`);
    }
    if (work.schedule?.date) parts.push(`तारीख: ${work.schedule.date}।`);
    if (work.schedule?.startTime) parts.push(`समय: ${work.schedule.startTime}${work.schedule.endTime ? ` से ${work.schedule.endTime}` : ""}।`);
    if (work.price_final) parts.push(`तय कीमत: ${work.price_final} रुपये।`);
    if (work.details?.contactNumber) parts.push(`संपर्क: ${work.details.contactNumber}।`);
    return parts.join(" ");
  }

  if (language === "te") {
    const parts = [];
    parts.push("కొత్త పని అందుబాటులో ఉంది.");
    if (work.work_type) parts.push(`పని రకం: ${work.work_type}.`);
    if (work.location?.address) parts.push(`ప్రదేశం: ${work.location.address}.`);
    if (isLabour) {
      if (work.details?.numberOfLabourers) parts.push(`${work.details.numberOfLabourers} మంది కూలీలు కావాలి.`);
      if (work.payment?.amountPerLabour) parts.push(`ఒక్కో కూలీకి ${work.payment.amountPerLabour} రూపాయలు.`);
    } else {
      if (work.details?.acres) parts.push(`${work.details.acres} ఎకరాలు.`);
      if (work.payment?.amountPerAcre) parts.push(`ఎకరాకు ${work.payment.amountPerAcre} రూపాయలు.`);
    }
    if (work.schedule?.date) parts.push(`తేదీ: ${work.schedule.date}.`);
    if (work.schedule?.startTime) parts.push(`సమయం: ${work.schedule.startTime}${work.schedule.endTime ? ` నుండి ${work.schedule.endTime}` : ""}.`);
    if (work.price_final) parts.push(`ఖరారు ధర: ${work.price_final} రూపాయలు.`);
    if (work.details?.contactNumber) parts.push(`సంప్రదించండి: ${work.details.contactNumber}.`);
    return parts.join(" ");
  }

  // English (default)
  const parts = [];
  parts.push("New work available.");
  if (work.work_type) parts.push(`Work type: ${work.work_type}.`);
  if (work.location?.address) parts.push(`Location: ${work.location.address}.`);
  if (isLabour) {
    if (work.details?.numberOfLabourers) parts.push(`${work.details.numberOfLabourers} labourers needed.`);
    if (work.payment?.amountPerLabour) parts.push(`Payment: ${work.payment.amountPerLabour} rupees per labour.`);
  } else {
    if (work.details?.machineType) parts.push(`Machine type: ${work.details.machineType}.`);
    if (work.details?.workSubType) parts.push(`Work: ${work.details.workSubType}.`);
    if (work.details?.cropType) parts.push(`Crop: ${work.details.cropType}.`);
    if (work.details?.acres) parts.push(`${work.details.acres} acres.`);
    if (work.payment?.amountPerAcre) parts.push(`Payment: ${work.payment.amountPerAcre} rupees per acre.`);
  }
  if (work.schedule?.date) parts.push(`Date: ${work.schedule.date}.`);
  if (work.schedule?.startTime) parts.push(`Time: ${work.schedule.startTime}${work.schedule.endTime ? ` to ${work.schedule.endTime}` : ""}.`);
  if (work.price_final) parts.push(`Final agreed price: ${work.price_final} rupees.`);
  if (work.details?.contactNumber) parts.push(`Contact: ${work.details.contactNumber}.`);
  return parts.join(" ");
}

/**
 * Listen button for Text-to-Speech on work cards
 * @param {Object} props
 * @param {Object} props.work - Work object to read aloud
 * @param {string} props.defaultLanguage - Default language code
 * @param {string} props.customText - Optional custom text to speak instead of work
 * @param {string} props.size - "sm" | "md"
 */
export default function VoiceListenButton({
  work,
  defaultLanguage = "en",
  customText,
  size = "sm",
}) {
  const [voiceLang, setVoiceLang] = useState(defaultLanguage);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const { isSpeaking, isSupported, speak, stop } = useTextToSpeech();

  const handleListen = () => {
    if (isSpeaking) {
      stop();
      return;
    }
    const text = customText || generateWorkSpeech(work, voiceLang);
    if (text) speak(text, voiceLang);
  };

  if (!isSupported) return null;

  const btnSize = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm";
  const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

  return (
    <div className="inline-flex items-center gap-1">
      {/* Language Toggle */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowLangMenu(!showLangMenu)}
          className="flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          title="Change voice language"
        >
          <Globe className="w-3 h-3" />
          {VOICE_LANGUAGES.find((l) => l.code === voiceLang)?.label || "EN"}
        </button>
        <AnimatePresence>
          {showLangMenu && (
            <motion.div
              initial={{ opacity: 0, y: 5, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 5, scale: 0.95 }}
              className="absolute top-full left-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-50 overflow-hidden"
            >
              {VOICE_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setVoiceLang(lang.code);
                    setShowLangMenu(false);
                  }}
                  className={`flex items-center gap-1.5 w-full px-3 py-1.5 text-xs transition-colors ${
                    voiceLang === lang.code
                      ? "bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Listen/Stop Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleListen}
        className={`relative flex items-center gap-1.5 ${btnSize} rounded-xl font-medium transition-all ${
          isSpeaking
            ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-300 dark:border-red-700"
            : "bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 border border-primary-300 dark:border-primary-700 hover:bg-primary-200 dark:hover:bg-primary-900/40"
        }`}
        title={isSpeaking ? "Stop listening" : "Listen to work details"}
      >
        {/* Waveform animation when speaking */}
        {isSpeaking && (
          <div className="flex items-center gap-0.5 mr-0.5">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{ scaleY: [0.4, 1, 0.4] }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                  delay: i * 0.15,
                }}
                className="w-0.5 h-3 bg-current rounded-full origin-center"
              />
            ))}
          </div>
        )}

        {isSpeaking ? (
          <>
            <VolumeX className={iconSize} />
            <span>Stop</span>
          </>
        ) : (
          <>
            <Volume2 className={iconSize} />
            <span>Listen</span>
          </>
        )}
      </motion.button>
    </div>
  );
}

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Globe, X, AlertCircle } from "lucide-react";
import useSpeechToText from "../hooks/useSpeechToText";

const VOICE_LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "hi", label: "हिंदी", flag: "🇮🇳" },
  { code: "te", label: "తెలుగు", flag: "🇮🇳" },
];

/**
 * Microphone button for Speech-to-Text input
 */
export default function VoiceMicButton({
  onTranscript,
  language: defaultLang = "en",
  placeholder = "Speak now...",
  size = "md",
  showLanguageSelector = true,
  className = "",
}) {
  const [voiceLang, setVoiceLang] = useState(defaultLang);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const hideTimerRef = useRef(null);

  // Keep onTranscript in a ref so the hook always calls the LATEST version
  const onTranscriptRef = useRef(onTranscript);
  useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);

  // Stable callback for the hook — never changes, reads ref internally
  const handleResult = (text) => {
    if (text && text.trim()) {
      onTranscriptRef.current?.(text);
    }
    // Auto-hide transcript popup after 4s
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setShowTranscript(false), 4000);
  };

  const {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
  } = useSpeechToText({
    language: voiceLang,
    continuous: true,
    onResult: handleResult,
  });

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleMicClick = (e) => {
    // Prevent form submission or any parent handler interference
    e.preventDefault();
    e.stopPropagation();

    if (isListening) {
      stopListening();
    } else {
      setShowTranscript(true);
      startListening();
    }
  };

  if (!isSupported) {
    return (
      <div className={`inline-flex items-center gap-1 ${className}`} title="Speech not supported in this browser. Use Chrome or Edge.">
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-200 dark:bg-slate-700 cursor-not-allowed opacity-50">
          <MicOff className="w-4 h-4 text-slate-400" />
        </div>
      </div>
    );
  }

  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-12 h-12",
  };

  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  return (
    <div className={`relative inline-flex items-center gap-1 ${className}`}>
      {/* Language Selector */}
      {showLanguageSelector && (
        <div className="relative">
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowLangMenu(!showLangMenu); }}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            title="Voice Language"
          >
            <Globe className="w-3 h-3" />
            {VOICE_LANGUAGES.find((l) => l.code === voiceLang)?.flag || "🌐"}
          </button>

          <AnimatePresence>
            {showLangMenu && (
              <motion.div
                initial={{ opacity: 0, y: -5, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -5, scale: 0.95 }}
                className="absolute bottom-full left-0 mb-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-50 overflow-hidden min-w-[120px]"
              >
                {VOICE_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (isListening) stopListening();
                      setVoiceLang(lang.code);
                      setShowLangMenu(false);
                    }}
                    className={`flex items-center gap-2 w-full px-3 py-2 text-xs font-medium transition-colors ${
                      voiceLang === lang.code
                        ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400"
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
      )}

      {/* Mic Button */}
      <button
        type="button"
        onClick={handleMicClick}
        className={`relative ${sizeClasses[size]} rounded-full flex items-center justify-center transition-all ${
          isListening
            ? "bg-red-500 text-white shadow-lg shadow-red-500/40 animate-pulse"
            : "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 hover:bg-emerald-600 hover:scale-110 active:scale-95"
        }`}
        title={isListening ? "Stop listening" : placeholder}
      >
        {/* Pulse rings when listening */}
        {isListening && (
          <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-30" />
        )}

        {isListening ? (
          <MicOff className={`${iconSizes[size]} relative z-10`} />
        ) : (
          <Mic className={`${iconSizes[size]} relative z-10`} />
        )}
      </button>

      {/* Transcript Popup */}
      <AnimatePresence>
        {showTranscript && (isListening || interimTranscript || transcript || error) && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 min-w-[220px] max-w-[320px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-50"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5">
                {isListening && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                  </span>
                )}
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isListening ? "Listening..." : "Done"}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowTranscript(false);
                  if (isListening) stopListening();
                }}
                className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-3 h-3 text-slate-400" />
              </button>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 break-words min-h-[20px]">
              {interimTranscript && (
                <span className="text-slate-400 italic">{interimTranscript}</span>
              )}
              {transcript && !interimTranscript && (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">{transcript}</span>
              )}
              {!transcript && !interimTranscript && isListening && (
                <span className="text-slate-400 italic">{placeholder}</span>
              )}
            </p>
            {error && (
              <div className="flex items-start gap-1.5 mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <AlertCircle className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

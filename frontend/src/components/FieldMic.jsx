import { useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff } from "lucide-react";
import useSpeechToText from "../hooks/useSpeechToText";
import { useTranslation } from "../hooks/useTranslation";

// Word-to-number converter for speech results
const WORD_NUMS = {
  zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,
  eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,
  eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,
  eighty:80,ninety:90
};

function wordsToNumber(str) {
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

function replaceSpokenNumbers(text) {
  return text.replace(
    /\b((?:(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|lac)[\s-]*)+)\b/gi,
    (match) => {
      const num = wordsToNumber(match);
      return isNaN(num) ? match : String(num);
    }
  );
}

// Parse date from spoken text
function parseSpokenDate(text) {
  const t = text.toLowerCase().trim();
  const today = new Date();

  if (t.includes("today") || t.includes("aaj") || t.includes("ఈరోజు")) {
    return formatDate(today);
  }
  if (t.includes("tomorrow") || t.includes("kal") || t.includes("రేపు")) {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return formatDate(d);
  }
  if (t.includes("day after tomorrow") || t.includes("parson") || t.includes("ఎల్లుండి")) {
    const d = new Date(today);
    d.setDate(d.getDate() + 2);
    return formatDate(d);
  }

  // "next monday", "this friday" etc.
  const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  for (let i = 0; i < days.length; i++) {
    if (t.includes(days[i])) {
      const d = new Date(today);
      const diff = (i - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + diff);
      return formatDate(d);
    }
  }

  // Try to match explicit date patterns: "25 february", "march 10", "10/03/2026"
  const s = replaceSpokenNumbers(t);
  const months = {january:0,february:1,march:2,april:3,may:4,june:5,july:6,august:7,september:8,october:9,november:10,december:11,
    jan:0,feb:1,mar:2,apr:3,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
  
  // "25 february" or "february 25"
  for (const [name, idx] of Object.entries(months)) {
    const m1 = s.match(new RegExp(`(\\d{1,2})\\s*(?:st|nd|rd|th)?\\s*(?:of\\s*)?${name}`, 'i'));
    if (m1) { const d = new Date(today.getFullYear(), idx, Number(m1[1])); if (d < today) d.setFullYear(d.getFullYear()+1); return formatDate(d); }
    const m2 = s.match(new RegExp(`${name}\\s*(\\d{1,2})`, 'i'));
    if (m2) { const d = new Date(today.getFullYear(), idx, Number(m2[1])); if (d < today) d.setFullYear(d.getFullYear()+1); return formatDate(d); }
  }

  // Fallback: just return digits if they look like a date
  const numMatch = s.match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/);
  if (numMatch) {
    const day = Number(numMatch[1]), month = Number(numMatch[2]) - 1;
    const year = numMatch[3] ? (Number(numMatch[3]) < 100 ? 2000 + Number(numMatch[3]) : Number(numMatch[3])) : today.getFullYear();
    return formatDate(new Date(year, month, day));
  }

  return null;
}

// Parse time from spoken text
function parseSpokenTime(text) {
  const s = replaceSpokenNumbers(text).toLowerCase().trim();

  // "7 am", "7:30 pm", "6 30 am"
  const m = s.match(/(\d{1,2})[\s:.]?(\d{2})?\s*(am|pm|a\.m|p\.m)?/i);
  if (m) {
    let hours = Number(m[1]);
    const mins = m[2] ? Number(m[2]) : 0;
    const period = (m[3] || "").replace(/\./g, "").toLowerCase();
    if (period === "pm" && hours < 12) hours += 12;
    if (period === "am" && hours === 12) hours = 0;
    if (hours >= 0 && hours <= 23 && mins >= 0 && mins <= 59) {
      return `${String(hours).padStart(2,"0")}:${String(mins).padStart(2,"0")}`;
    }
  }
  return null;
}

function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

/**
 * Inline mic button for a single form field.
 * Designed to be positioned inside an input (absolute right).
 *
 * Props:
 *  - onValue(value: string) — called with the processed value
 *  - type: "number" | "text" | "phone" | "date" | "time" | "currency" | "select"
 *  - options: string[] — for type="select", list of valid option values
 *  - placeholder: string — tooltip/title
 */
export default function FieldMic({ onValue, type = "text", options, placeholder = "Speak..." }) {
  const { language } = useTranslation();
  const onValueRef = useRef(onValue);
  useEffect(() => { onValueRef.current = onValue; }, [onValue]);

  const handleResult = useCallback((text) => {
    if (!text || !text.trim()) return;
    const raw = text.trim();
    const s = replaceSpokenNumbers(raw).toLowerCase();

    let value = null;

    switch (type) {
      case "number":
      case "currency": {
        // Extract the first number found
        const numMatch = s.match(/(\d+\.?\d*)/);
        if (numMatch) value = numMatch[1];
        break;
      }
      case "phone": {
        // Extract 10 consecutive digits
        const digits = s.replace(/\D/g, "");
        const phoneMatch = digits.match(/(\d{10})/);
        if (phoneMatch) value = phoneMatch[1];
        else if (digits.length > 0) value = digits;
        break;
      }
      case "date": {
        value = parseSpokenDate(raw);
        break;
      }
      case "time": {
        value = parseSpokenTime(raw);
        break;
      }
      case "select": {
        // Match spoken text against provided options (case-insensitive)
        if (options && options.length > 0) {
          const lower = s;
          for (const opt of options) {
            if (lower.includes(opt.toLowerCase())) {
              value = opt;
              break;
            }
          }
        }
        if (!value) value = raw;
        break;
      }
      default:
        // text — use raw transcription
        value = raw;
    }

    if (value) {
      onValueRef.current?.(value);
    }
  }, [type, options]);

  const {
    isListening,
    interimTranscript,
    isSupported,
    startListening,
    stopListening,
  } = useSpeechToText({
    language,
    continuous: false,
    onResult: handleResult,
  });

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (!isSupported) return null;

  return (
    <div className="absolute right-2 top-1/2 -translate-y-1/2 z-10">
      <motion.button
        type="button"
        onClick={handleClick}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.9 }}
        className={`relative w-7 h-7 rounded-full flex items-center justify-center transition-all ${
          isListening
            ? "bg-red-500 text-white shadow-lg shadow-red-500/40"
            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25"
        }`}
        title={isListening ? "Stop" : placeholder}
      >
        {/* Pulse ring while listening */}
        {isListening && (
          <motion.span
            className="absolute inset-0 rounded-full bg-red-500"
            animate={{ scale: [1, 1.6], opacity: [0.4, 0] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        )}
        {isListening ? (
          <MicOff className="w-3.5 h-3.5 relative z-10" />
        ) : (
          <Mic className="w-3.5 h-3.5 relative z-10" />
        )}
      </motion.button>

      {/* Floating interim indicator */}
      <AnimatePresence>
        {isListening && interimTranscript && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute right-0 bottom-full mb-1 bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 rounded-lg shadow-lg px-2.5 py-1 z-50 whitespace-nowrap max-w-[200px] truncate"
          >
            <span className="text-xs text-emerald-600 dark:text-emerald-400 italic">{interimTranscript}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

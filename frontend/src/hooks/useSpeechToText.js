import { useState, useRef, useCallback, useEffect } from "react";

// Language code mapping for Web Speech API
const LANG_MAP = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
  ta: "ta-IN",
};

/**
 * Custom hook for Speech-to-Text using Web Speech API
 * Uses refs for callbacks to avoid stale closure issues.
 */
export default function useSpeechToText({
  language = "en",
  continuous = true,
  onResult,
  onInterim,
} = {}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef(null);
  const mountedRef = useRef(true);

  // Keep callbacks in refs so recognition always calls the LATEST version
  const onResultRef = useRef(onResult);
  const onInterimRef = useRef(onInterim);
  useEffect(() => { onResultRef.current = onResult; }, [onResult]);
  useEffect(() => { onInterimRef.current = onInterim; }, [onInterim]);

  // Check browser support
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setIsSupported(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (_) { /* ignore */ }
        recognitionRef.current = null;
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition not supported. Use Chrome or Edge.");
      setIsSupported(false);
      return;
    }

    // Abort any existing recognition first
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) { /* ignore */ }
      recognitionRef.current = null;
    }

    // Small delay to let the previous instance fully close
    setTimeout(() => {
      if (!mountedRef.current) return;

      try {
        const recognition = new SpeechRecognition();
        recognition.lang = LANG_MAP[language] || "en-IN";
        recognition.continuous = continuous;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          if (!mountedRef.current) return;
          setIsListening(true);
          setError(null);
          setTranscript("");
          setInterimTranscript("");
        };

        recognition.onresult = (event) => {
          if (!mountedRef.current) return;
          let finalText = "";
          let interimText = "";

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const r = event.results[i];
            if (r.isFinal) {
              finalText += r[0].transcript;
            } else {
              interimText += r[0].transcript;
            }
          }

          if (interimText) {
            setInterimTranscript(interimText);
            onInterimRef.current?.(interimText);
          }

          if (finalText) {
            setTranscript(finalText);
            setInterimTranscript("");
            // Always call the LATEST callback via ref — no stale closures
            onResultRef.current?.(finalText);
          }
        };

        recognition.onerror = (event) => {
          if (!mountedRef.current) return;
          // "aborted" is expected when we stop manually — ignore it
          if (event.error === "aborted") return;
          if (event.error === "no-speech") {
            setError("No speech detected. Tap mic and try again.");
          } else if (event.error === "not-allowed") {
            setError("Microphone blocked. Allow mic access in browser settings.");
          } else if (event.error === "network") {
            setError("Network error. Check your internet connection.");
          } else {
            setError(`Speech error: ${event.error}`);
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          if (!mountedRef.current) return;
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        if (!mountedRef.current) return;
        console.error("Speech recognition start failed:", err);
        setError("Failed to start speech recognition. Try again.");
        setIsListening(false);
      }
    }, 100);
  }, [language, continuous]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) { /* ignore */ }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setError(null);
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    resetTranscript,
  };
}

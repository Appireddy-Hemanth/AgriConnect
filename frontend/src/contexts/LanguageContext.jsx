import { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

// State to language mapping based on location
const STATE_LANGUAGE_MAP = {
  'Tamil Nadu': 'ta',
  'Andhra Pradesh': 'te',
  'Telangana': 'te',
  'Karnataka': 'te', // Can be changed to Kannada if added
  'Kerala': 'ta', // Can be changed to Malayalam if added
  'Maharashtra': 'hi',
  'Gujarat': 'hi',
  'Rajasthan': 'hi',
  'Madhya Pradesh': 'hi',
  'Uttar Pradesh': 'hi',
  'Bihar': 'hi',
  'Jharkhand': 'hi',
  'Chhattisgarh': 'hi',
  'Haryana': 'hi',
  'Punjab': 'hi',
  'Himachal Pradesh': 'hi',
  'Uttarakhand': 'hi',
  'Delhi': 'hi',
};

const detectLanguageFromLocation = async () => {
  try {
    // Get user's position
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    });

    const { latitude, longitude } = position.coords;

    // Reverse geocoding using OpenStreetMap Nominatim API (free)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'AgriLink-Pro'
        }
      }
    );

    const data = await response.json();
    const state = data.address?.state;

    // Return language based on state, default to English
    return STATE_LANGUAGE_MAP[state] || 'en';
  } catch (error) {
    console.log('Location detection failed, using default language:', error.message);
    return 'en'; // Default to English if location fails
  }
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('agrilink_language') || 'en';
  });
  const [isDetecting, setIsDetecting] = useState(false);

  useEffect(() => {
    const initLanguage = async () => {
      // Check if language was manually set
      const manuallySet = localStorage.getItem('agrilink_language_manual');
      
      if (!manuallySet) {
        setIsDetecting(true);
        const detectedLang = await detectLanguageFromLocation();
        setLanguage(detectedLang);
        localStorage.setItem('agrilink_language', detectedLang);
        setIsDetecting(false);
      }
    };

    initLanguage();
  }, []);

  useEffect(() => {
    localStorage.setItem('agrilink_language', language);
  }, [language]);

  const changeLanguage = (lang) => {
    setLanguage(lang);
    // Mark as manually set so auto-detection doesn't override
    localStorage.setItem('agrilink_language_manual', 'true');
  };

  const resetToAutoDetect = async () => {
    localStorage.removeItem('agrilink_language_manual');
    setIsDetecting(true);
    const detectedLang = await detectLanguageFromLocation();
    setLanguage(detectedLang);
    localStorage.setItem('agrilink_language', detectedLang);
    setIsDetecting(false);
  };

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, resetToAutoDetect, isDetecting }}>
      {children}
    </LanguageContext.Provider>
  );
};

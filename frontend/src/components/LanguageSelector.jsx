import { useState, useRef, useEffect } from 'react';
import { Languages, MapPin } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export default function LanguageSelector() {
  const { language, changeLanguage, resetToAutoDetect, isDetecting } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  
  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' }
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLanguageChange = (code) => {
    console.log('Changing language to:', code);
    changeLanguage(code);
    setIsOpen(false);
  };

  const handleAutoDetect = async () => {
    await resetToAutoDetect();
    setIsOpen(false);
  };

  const currentLang = languages.find(l => l.code === language);
  console.log('Current language:', language, currentLang);

  return (
    <div className="relative z-[100]" ref={dropdownRef}>
      <button 
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          console.log('Toggle dropdown, current state:', isOpen);
          setIsOpen(!isOpen);
        }}
        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-green-50 to-green-100 dark:from-gray-700 dark:to-gray-600 border border-green-200 dark:border-gray-600 hover:from-green-100 hover:to-green-200 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-all shadow-sm"
      >
        <Languages className="w-4 h-4 text-green-600 dark:text-green-400" />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
          {isDetecting ? 'Detecting...' : (currentLang?.name || 'English')}
        </span>
      </button>
      
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 z-[102] overflow-hidden">
          {/* Auto-detect option */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleAutoDetect();
            }}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors border-b border-slate-200 dark:border-slate-700 rounded-t-xl text-green-600 dark:text-green-400"
          >
            <MapPin className="w-5 h-5" />
            <span className="font-medium text-sm">Auto-detect by Location</span>
          </button>
          
          {/* Manual language options */}
          {languages.map((lang) => (
            <button
              type="button"
              key={lang.code}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleLanguageChange(lang.code);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors last:rounded-b-xl ${
                language === lang.code ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-200'
              }`}
            >
              <span className="text-2xl">{lang.flag}</span>
              <span className="font-medium">{lang.name}</span>
              {language === lang.code && <span className="ml-auto text-primary-500">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

import { en } from './en';
import { te } from './te';
import { hi } from './hi';
import { ta } from './ta';

export const translations = {
  en,
  te,
  hi,
  ta
};

export const getTranslation = (language, key) => {
  return translations[language]?.[key] || translations.en[key] || key;
};

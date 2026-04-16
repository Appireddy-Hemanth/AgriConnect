# Location-Based Language Detection

## Overview
The app now automatically detects the user's language based on their GPS location and sets the appropriate language.

## How It Works

### 1. Automatic Detection on First Visit
- When a user visits the app for the first time, it requests location permission
- Uses GPS coordinates to detect the user's state in India
- Automatically sets the language based on the state

### 2. State to Language Mapping

| State | Language |
|-------|----------|
| Tamil Nadu | Tamil (ta) |
| Andhra Pradesh | Telugu (te) |
| Telangana | Telugu (te) |
| Karnataka | Telugu (te) |
| Kerala | Tamil (ta) |
| Maharashtra | Hindi (hi) |
| Gujarat | Hindi (hi) |
| Rajasthan | Hindi (hi) |
| Madhya Pradesh | Hindi (hi) |
| Uttar Pradesh | Hindi (hi) |
| Bihar | Hindi (hi) |
| Jharkhand | Hindi (hi) |
| Chhattisgarh | Hindi (hi) |
| Haryana | Hindi (hi) |
| Punjab | Hindi (hi) |
| Himachal Pradesh | Hindi (hi) |
| Uttarakhand | Hindi (hi) |
| Delhi | Hindi (hi) |
| Other States | English (en) |

### 3. Manual Override
- Users can manually change the language from the language selector
- Manual selection is saved and won't be overridden by auto-detection
- Users can click "Auto-detect by Location" to re-enable automatic detection

## Features

✅ **GPS-based detection** - Uses browser geolocation API
✅ **Reverse geocoding** - Converts coordinates to state name using OpenStreetMap
✅ **Persistent choice** - Remembers manual language selection
✅ **Fallback to English** - If location detection fails or permission denied
✅ **Re-detect option** - Users can trigger auto-detection anytime
✅ **Loading state** - Shows "Detecting..." while fetching location

## User Experience

### First Visit Flow:
1. User opens the app
2. Browser asks for location permission
3. If granted: Language auto-detected based on state
4. If denied: Defaults to English
5. User can manually change language anytime

### Language Selector:
- **Auto-detect by Location** (🗺️) - Re-enables automatic detection
- **English** (🇬🇧)
- **తెలుగు** (🇮🇳) - Telugu
- **हिंदी** (🇮🇳) - Hindi
- **தமிழ்** (🇮🇳) - Tamil

## Technical Details

### APIs Used:
- **Geolocation API** - Browser native API for GPS coordinates
- **OpenStreetMap Nominatim** - Free reverse geocoding service

### Storage:
- `agrilink_language` - Current language code
- `agrilink_language_manual` - Flag indicating manual selection

### Privacy:
- Location is only used for language detection
- No location data is stored or sent to backend
- Users can deny location permission and use manual selection

## Error Handling

- Location permission denied → Default to English
- GPS unavailable → Default to English
- Network error → Default to English
- Unknown state → Default to English

## Future Enhancements

- Add more regional languages (Kannada, Malayalam, Bengali, etc.)
- District-level language detection for more accuracy
- Offline language detection using IP-based geolocation
- Language preference in user profile

---

**Feature Version**: 1.0  
**Last Updated**: 2024

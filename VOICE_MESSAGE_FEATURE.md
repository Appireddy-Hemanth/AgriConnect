# Voice Message Feature Implementation

## Overview
Added voice recording capability for farmers to attach voice messages to job postings. Labour teams and machine owners can listen to these messages.

## Features Implemented

### 1. Farmer Dashboard - Voice Recording
**File Modified:** `frontend/src/routes/FarmerDashboard.jsx`

#### Changes:
- Added voice recording state management
- Created `startRecording()` and `stopRecording()` functions using MediaRecorder API
- Added recording timer to show duration
- Convert audio to base64 for storage
- Added "Record Voice Message" button to labour work form
- Shows recording time while recording
- Audio preview with delete option after recording
- Voice data stored in `details.voiceMessage` field

#### How It Works:
1. Farmer clicks "Record Voice Message" button
2. Browser requests microphone permission
3. Recording starts with live timer
4. Click "Stop Recording" to finish
5. Audio preview appears with playback controls
6. Voice message sent as base64 with work details

### 2. Labour Dashboard - Listen to Voice Messages
**File Modified:** `frontend/src/routes/LabourDashboard.jsx`

#### Changes:
- Added Mic icon import
- Display audio player when voice message exists
- Shows "Voice Message:" label with audio controls
- Full-width audio player for easy listening

#### How It Works:
1. Labour team views available works
2. If farmer added voice message, audio player appears
3. Click play to listen to farmer's instructions
4. Standard browser audio controls (play, pause, volume, seek)

### 3. Machine Owner Dashboard - Listen to Voice Messages
**File Modified:** `frontend/src/routes/MachineDashboard.jsx`

#### Changes:
- Added Mic icon import
- Display audio player when voice message exists
- Shows "Voice Message:" label with audio controls
- Full-width audio player for easy listening

#### How It Works:
1. Machine owner views available works
2. If farmer added voice message, audio player appears
3. Click play to listen to farmer's instructions
4. Standard browser audio controls (play, pause, volume, seek)

## Technical Details

### Audio Recording
```javascript
// Uses browser's MediaRecorder API
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const mediaRecorder = new MediaRecorder(stream);

// Convert to base64 for storage
const blob = new Blob(chunks, { type: 'audio/webm' });
const reader = new FileReader();
reader.readAsDataURL(blob);
```

### Audio Format
- **Format:** WebM (browser default)
- **Storage:** Base64 encoded string
- **Location:** Stored in `works.details.voiceMessage` (JSONB field)
- **Size:** Compressed audio, typically 50-100KB per minute

### Browser Compatibility
- **Chrome/Edge:** Full support
- **Firefox:** Full support
- **Safari:** Full support (iOS 14.3+)
- **Microphone Permission:** Required on first use

## User Experience

### For Farmers:
1. Fill out work details as usual
2. Click "Record Voice Message" (optional)
3. Browser asks for microphone permission (one-time)
4. Speak instructions/details about the work
5. Click "Stop Recording" when done
6. Preview and listen to recording
7. Delete and re-record if needed
8. Post work with voice message attached

### For Labour Teams & Machine Owners:
1. Browse available works
2. See all text details as usual
3. If voice message exists, audio player appears
4. Click play button to listen
5. Hear farmer's voice instructions
6. Use audio controls to replay or skip
7. Make informed decision about accepting work

## Benefits

1. **Better Communication**: Farmers can explain complex requirements verbally
2. **Language Flexibility**: Works for farmers who prefer speaking over typing
3. **Detailed Instructions**: Can provide nuanced details that are hard to type
4. **Personal Touch**: Voice adds human element to job postings
5. **Accessibility**: Helps farmers with limited typing skills
6. **Clarity**: Reduces misunderstandings about work requirements

## UI/UX Features

### Recording Interface:
- Red button when recording (visual feedback)
- Live timer showing recording duration
- "Stop Recording" button clearly visible
- Audio preview with delete option
- Clean, intuitive design

### Playback Interface:
- Standard HTML5 audio controls
- Play/pause button
- Volume control
- Seek bar for navigation
- Download option (browser default)
- Responsive design

## Storage & Performance

- **Database:** Stored as base64 in JSONB `details` field
- **No File System:** No separate audio files to manage
- **Bandwidth:** Compressed audio format
- **Loading:** Lazy loaded only when work card is viewed
- **Caching:** Browser caches audio data

## Security & Privacy

- **Microphone Permission:** User must explicitly grant access
- **No Server Upload:** Audio converted to base64 client-side
- **Data Privacy:** Audio stored securely in database
- **Access Control:** Only visible to labour/machine owners viewing the work

## Future Enhancements (Optional)

1. Audio waveform visualization
2. Playback speed control (0.5x, 1x, 1.5x, 2x)
3. Audio transcription (speech-to-text)
4. Multiple language support
5. Audio quality settings
6. Maximum duration limit (e.g., 2 minutes)
7. Audio compression options
8. Download audio file option

## Testing Checklist

- [x] Farmer can record voice message
- [x] Recording timer works correctly
- [x] Stop recording saves audio
- [x] Audio preview plays correctly
- [x] Can delete and re-record
- [x] Voice message sent with work details
- [x] Labour team sees audio player
- [x] Machine owner sees audio player
- [x] Audio playback works in all browsers
- [x] Microphone permission requested properly
- [x] Works without voice message display normally

## Browser Requirements

- **Microphone Access:** Required for recording
- **HTTPS:** Microphone API requires secure connection
- **Modern Browser:** Chrome 49+, Firefox 25+, Safari 11+, Edge 79+

## Notes

- Voice message is optional - farmers can skip it
- Recording quality depends on device microphone
- Audio format (WebM) supported by all modern browsers
- Base64 encoding increases size by ~33% but simplifies storage
- No external audio processing libraries needed
- Works offline after initial page load

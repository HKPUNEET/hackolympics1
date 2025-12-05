# Onboarding Flow Documentation

## Overview
A complete 3-step onboarding flow has been added to the KhetKaDoctor app with the following screens:

### 1. Name Screen (`app/onboarding/name.tsx`)
- Collects user's name
- Validates input (required field)
- Stores name in AsyncStorage under key `userName`
- Progress indicator: Step 1/3

### 2. Location Screen (`app/onboarding/location.tsx`)
- Two options for location capture:
  - **Automatic GPS**: Uses expo-location to get current coordinates
  - **Manual Entry**: Allows manual input of latitude/longitude
- Validates coordinates (lat: -90 to 90, lng: -180 to 180)
- Stores location in AsyncStorage under key `userLocation`
- Displays captured location
- Skip option available
- Progress indicator: Step 2/3

### 3. Camera Screen (`app/onboarding/camera.tsx`)
- Optional profile photo capture using front camera
- Visual frame guide for photo alignment
- Preview captured image
- Option to retake photo
- Stores image URI in AsyncStorage under key `profileImage`
- Skip option available
- Progress indicator: Step 3/3

## Implementation Details

### Navigation Flow
1. App checks AsyncStorage for `onboardingComplete` flag on startup
2. If not completed, redirects to `/onboarding/name`
3. User progresses through: name → location → camera
4. Upon completion, sets `onboardingComplete` to 'true'
5. Redirects to main app `/(tabs)`

### Key Files Modified
- `app/_layout.tsx`: Added onboarding state management and routing logic
- `package.json`: Added `expo-location` dependency
- Created new directory: `app/onboarding/`

### AsyncStorage Keys
- `onboardingComplete`: 'true' when finished
- `userName`: User's entered name
- `userLocation`: JSON stringified coordinates `{latitude, longitude}`
- `profileImage`: Image URI from camera

### Dependencies Added
- `expo-location`: ~17.0.1 - For GPS location access

### Permissions Required
- **Location**: Requested automatically on location screen
- **Camera**: Requested automatically on camera screen

## Usage

### Running the App
```bash
cd KhetKaDoctor-Final
npm install
npm start
```

### Testing Onboarding
To test the onboarding flow again after completing it:
1. Clear AsyncStorage in your app
2. Or manually delete the `onboardingComplete` key
3. Restart the app

### Accessing Stored Data
```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

// Get user name
const name = await AsyncStorage.getItem('userName');

// Get location
const locationStr = await AsyncStorage.getItem('userLocation');
const location = JSON.parse(locationStr); // {latitude, longitude}

// Get profile image
const imageUri = await AsyncStorage.getItem('profileImage');
```

## Features
- ✅ 3-step guided onboarding flow
- ✅ Name collection with validation
- ✅ Location via GPS or manual coordinates
- ✅ Optional profile photo with camera
- ✅ Skip options for optional steps
- ✅ Progress indicators on each screen
- ✅ Data persistence with AsyncStorage
- ✅ Automatic routing based on completion status
- ✅ Hindi/Devanagari text support throughout

## UI/UX Highlights
- Green color scheme matching existing app theme (#006400)
- Visual feedback for captured data
- Clear CTAs and skip options
- Responsive layouts
- Loading states for async operations
- Permission request handling with fallbacks

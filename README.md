# AgriSmart - Mobile Application (Khet Ka Doctor)

This is the Expo React Native mobile application for the AgriSmart project. It features onboarding, real-time sensor integration (including soil moisture, temperature, and humidity), satellite scanning dashboards, pest risk monitoring, and trilingual support (English, Hindi, Kannada).

---

## 🛠️ Installation & Setup

### 1. Prerequisites
- **Node.js LTS** (version 18 or higher recommended) installed.
- **Expo Go** app installed on your physical mobile device (Android or iOS) to run/test the app, or an emulator set up via Android Studio / Xcode.

### 2. Install Dependencies
Open your terminal in this repository's root directory and run:

```bash
npm install
```

---

## 🚀 Running the App

Start the Expo development server:

```bash
npx expo start
```

This will spin up the Expo Developer Tools in your terminal and print a QR code.

### To view the app:
1. **On a Physical Device:**
   - Install the **Expo Go** app from the Google Play Store or Apple App Store.
   - Scan the QR code printed in the terminal (Android: use the scanner inside Expo Go; iOS: use the default Camera app).
2. **On an Emulator:**
   - Press `a` in the terminal for Android Emulator.
   - Press `i` in the terminal for iOS Simulator.
3. **On a Web Browser:**
   - Press `w` in the terminal.

---

## 📡 Sensor Integration (FastAPI Backend)

The app fetches real-time sensor data from the local FastAPI python server.

### Setup Backend Connection:
- Make sure the local python backend (from the `sensor` repository) is running on **port 8001** (`http://localhost:8001`).
- The fetch configuration is set to `http://localhost:8001/api/sensor` inside [app/irrigation.tsx](file:///c:/Users/H%20K%20Puneet/WebstormProjects/hackolympics/app/irrigation.tsx).
- **Note on Physical Devices:** If you are testing the app on a physical phone via Expo Go, you must ensure both your PC and phone are on the same Wi-Fi network, and change `localhost` in `app/irrigation.tsx` to your PC's local network IP address (e.g., `http://192.168.1.5:8001/api/sensor`).

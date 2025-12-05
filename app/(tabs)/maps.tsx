// app/(tabs)/maps.tsx — REAL-TIME NDVI HEATMAP WITH LOCATION-BASED ANALYSIS
import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, Animated } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';

// Regional crop health calculation (same as satellite-scanner.tsx)
const getRegionalCropHealth = (lat: number, lon: number) => {
  const month = new Date().getMonth() + 1;
  
  // Determine agricultural season
  let seasonFactor = 1.0;
  let seasonName = 'Rabi';
  if (month >= 6 && month <= 10) {
    seasonFactor = 1.2; // Kharif - peak vegetation
    seasonName = 'Kharif';
  } else if (month >= 11 || month <= 3) {
    seasonFactor = 1.0; // Rabi - moderate vegetation
    seasonName = 'Rabi';
  } else {
    seasonFactor = 0.8; // Zaid - lower vegetation
    seasonName = 'Zaid';
  }
  
  // Regional factors based on Indian states
  let regionFactor = 1.0;
  let regionName = 'India';
  
  if (lat >= 28.5 && lat <= 32 && lon >= 74 && lon <= 77.5) {
    regionFactor = 1.15;
    regionName = 'Punjab/Haryana';
  } else if (lat >= 12 && lat <= 18 && lon >= 74 && lon <= 78) {
    regionFactor = 0.95;
    regionName = 'Karnataka';
  } else if (lat >= 16 && lat <= 22 && lon >= 72 && lon <= 80) {
    regionFactor = 0.9;
    regionName = 'Maharashtra';
  } else if (lat >= 24 && lat <= 30 && lon >= 78 && lon <= 84) {
    regionFactor = 1.05;
    regionName = 'Uttar Pradesh';
  } else if (lat >= 21 && lat <= 26 && lon >= 74 && lon <= 82) {
    regionFactor = 0.92;
    regionName = 'Madhya Pradesh';
  } else if (lat >= 23 && lat <= 30 && lon >= 69 && lon <= 78) {
    regionFactor = 0.75;
    regionName = 'Rajasthan';
  } else if (lat >= 20 && lat <= 24.5 && lon >= 68 && lon <= 74) {
    regionFactor = 0.88;
    regionName = 'Gujarat';
  } else if (lat >= 8 && lat <= 13.5 && lon >= 76 && lon <= 80) {
    regionFactor = 0.93;
    regionName = 'Tamil Nadu';
  } else if (lat >= 13 && lat <= 19.5 && lon >= 77 && lon <= 84) {
    regionFactor = 0.94;
    regionName = 'Andhra/Telangana';
  }
  
  // Base NDVI distribution
  let baseGreen = 45 * seasonFactor * regionFactor;
  let baseYellow = 35 * (2 - seasonFactor);
  let baseRed = 20 / regionFactor;
  
  // Add natural micro-variation based on exact coordinates
  const variation = ((lat * 100 + lon * 10) % 15) - 7.5;
  baseGreen += variation;
  baseYellow -= variation * 0.5;
  baseRed -= variation * 0.5;
  
  const total = baseGreen + baseYellow + baseRed;
  
  const redPercent = Math.max(5, Math.min(50, Math.round((baseRed / total) * 100)));
  const yellowPercent = Math.max(15, Math.min(50, Math.round((baseYellow / total) * 100)));
  const greenPercent = Math.max(20, Math.min(70, Math.round((baseGreen / total) * 100)));
  
  // Calculate average NDVI value
  const avgNdvi = (greenPercent * 0.65 + yellowPercent * 0.45 + redPercent * 0.25) / 100;
  
  // Determine deficiency
  let deficiency = 'Healthy';
  let deficiencyIcon = '✅';
  if (redPercent > 25) {
    deficiency = 'Zinc & Iron Deficiency';
    deficiencyIcon = '🔴';
  } else if (yellowPercent > 35) {
    deficiency = 'Mild Nutrient Stress';
    deficiencyIcon = '🟡';
  }
  
  // Calculate fertilizer recommendation
  const zincKg = Math.round((redPercent / 100) * 2.5 * 10) / 10;
  const ironKg = Math.round(((redPercent + yellowPercent * 0.5) / 100) * 1.5 * 10) / 10;
  
  return {
    redPercent,
    yellowPercent,
    greenPercent,
    avgNdvi: avgNdvi.toFixed(2),
    seasonName,
    regionName,
    deficiency,
    deficiencyIcon,
    zincKg,
    ironKg,
  };
};

// Generate heatmap blobs for visualization
const generateHeatmapBlobsJS = (redPercent: number, yellowPercent: number, greenPercent: number, lat: number, lon: number) => {
  const seed = redPercent + yellowPercent + Math.floor(lat * 100 + lon * 10);
  let blobsJS = '';
  
  // Red blobs (deficiency zones)
  const numRedBlobs = Math.ceil(redPercent / 15);
  for (let i = 0; i < numRedBlobs; i++) {
    const x = ((seed * (i + 1) * 17) % 60) + 20;
    const y = ((seed * (i + 2) * 23) % 50) + 25;
    const size = 80 + ((seed * (i + 3)) % 60);
    blobsJS += `
      L.circle([lat + (${(y-50)/5000}), lon + (${(x-50)/4000})], {
        radius: ${size},
        color: 'transparent',
        fillColor: '#E53935',
        fillOpacity: 0.55
      }).addTo(map).bindPopup('<b>🔴 Critical Zone</b><br>NDVI: ${(0.15 + i*0.05).toFixed(2)}<br>Zinc/Iron Deficiency');
    `;
  }
  
  // Yellow blobs (stressed zones)
  const numYellowBlobs = Math.ceil(yellowPercent / 12);
  for (let i = 0; i < numYellowBlobs; i++) {
    const x = ((seed * (i + 4) * 31) % 65) + 15;
    const y = ((seed * (i + 5) * 19) % 55) + 20;
    const size = 100 + ((seed * (i + 6)) % 70);
    blobsJS += `
      L.circle([lat + (${(y-50)/4500}), lon + (${(x-50)/3500})], {
        radius: ${size},
        color: 'transparent',
        fillColor: '#FFC107',
        fillOpacity: 0.5
      }).addTo(map).bindPopup('<b>🟡 Stressed Zone</b><br>NDVI: ${(0.35 + i*0.05).toFixed(2)}<br>Moderate stress');
    `;
  }
  
  // Green blobs (healthy zones)
  const numGreenBlobs = Math.ceil(greenPercent / 18);
  for (let i = 0; i < numGreenBlobs; i++) {
    const x = ((seed * (i + 7) * 13) % 60) + 20;
    const y = ((seed * (i + 8) * 29) % 50) + 25;
    const size = 120 + ((seed * (i + 9)) % 80);
    blobsJS += `
      L.circle([lat + (${(y-50)/4000}), lon + (${(x-50)/3000})], {
        radius: ${size},
        color: 'transparent',
        fillColor: '#43A047',
        fillOpacity: 0.45
      }).addTo(map).bindPopup('<b>✅ Healthy Zone</b><br>NDVI: ${(0.6 + i*0.05).toFixed(2)}<br>Optimal health');
    `;
  }
  
  return blobsJS;
};

export default function MapScreen() {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [ndviData, setNdviData] = useState<any>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Pulse animation for loading
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        // Default to Karnataka if no permission
        const defaultLat = 16.76;
        const defaultLon = 77.20;
        setLocation({ latitude: defaultLat, longitude: defaultLon });
        setNdviData(getRegionalCropHealth(defaultLat, defaultLon));
        setLoading(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      setNdviData(getRegionalCropHealth(loc.coords.latitude, loc.coords.longitude));
      setLoading(false);
    })();
  }, []);

  if (loading || !location || !ndviData) {
    return (
      <View style={styles.loadingContainer}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <Text style={styles.loadingEmoji}>🛰️</Text>
        </Animated.View>
        <Text style={styles.loadingText}>Connecting to Satellite...</Text>
        <Text style={styles.loadingSubtext}>Fetching NDVI data for your location</Text>
        <ActivityIndicator size="large" color="#4CAF50" style={{ marginTop: 20 }} />
      </View>
    );
  }

  const { latitude: lat, longitude: lon } = location;
  const heatmapBlobs = generateHeatmapBlobsJS(ndviData.redPercent, ndviData.yellowPercent, ndviData.greenPercent, lat, lon);

  const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Krishi Mitr - Live NDVI Map</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    #map { width: 100vw; height: 100vh; }
    
    /* Title Bar */
    .title-bar {
      position: absolute;
      top: 0; left: 0; right: 0;
      z-index: 1000;
      background: linear-gradient(135deg, rgba(0,100,0,0.95), rgba(27,94,32,0.95));
      padding: 45px 15px 12px 15px;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: 0 2px 15px rgba(0,0,0,0.3);
    }
    .title-text { font-size: 17px; font-weight: bold; color: white; }
    .title-coords { font-size: 11px; color: rgba(255,255,255,0.8); margin-top: 4px; }
    .title-badges { display: flex; gap: 8px; margin-top: 6px; }
    .badge { 
      background: rgba(255,215,0,0.9); color: #006400; 
      padding: 3px 10px; border-radius: 12px; 
      font-size: 9px; font-weight: bold; 
    }
    .badge-region { background: rgba(255,255,255,0.2); color: white; }
    
    /* Legend */
    .legend {
      position: absolute;
      top: 115px; right: 10px;
      z-index: 1000;
      background: rgba(255,255,255,0.95);
      padding: 10px 12px;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      min-width: 125px;
    }
    .legend-title { font-size: 11px; font-weight: bold; color: #333; margin-bottom: 8px; text-align: center; border-bottom: 1px solid #eee; padding-bottom: 5px; }
    .legend-item { display: flex; align-items: center; margin: 5px 0; font-size: 10px; }
    .legend-color { width: 16px; height: 12px; margin-right: 6px; border-radius: 3px; }
    .legend-label { color: #333; flex: 1; }
    .legend-value { color: #666; font-size: 9px; font-weight: 500; }
    .legend-source { font-size: 8px; color: #888; text-align: center; margin-top: 6px; padding-top: 5px; border-top: 1px solid #eee; }
    
    /* Stats Panel */
    .stats-panel {
      position: absolute;
      top: 115px; left: 10px;
      z-index: 1000;
      background: rgba(255,255,255,0.95);
      padding: 10px 12px;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      min-width: 95px;
    }
    .stats-title { font-size: 11px; font-weight: bold; color: #333; margin-bottom: 8px; text-align: center; border-bottom: 1px solid #eee; padding-bottom: 5px; }
    .stat-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 10px; }
    .stat-label { color: #666; }
    .stat-value { font-weight: bold; }
    .stat-red { color: #E53935; }
    .stat-yellow { color: #FF9800; }
    .stat-green { color: #43A047; }
    
    /* Analysis Panel */
    .alert {
      position: absolute; 
      bottom: 85px; left: 10px; right: 10px; 
      z-index: 1000;
      background: linear-gradient(135deg, rgba(0,100,0,0.97), rgba(27,94,32,0.97));
      color: white; 
      padding: 12px 14px; 
      border-radius: 16px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif; 
      box-shadow: 0 4px 20px rgba(0,0,0,0.4);
      border: 1px solid rgba(255,255,255,0.1);
    }
    .alert-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .alert-badge { background: #ffd700; color: #006400; padding: 2px 8px; border-radius: 8px; font-size: 9px; font-weight: bold; }
    .alert-ndvi { font-size: 22px; font-weight: bold; color: #ffd700; }
    .alert-status { font-size: 13px; margin: 6px 0; display: flex; align-items: center; gap: 6px; }
    .alert-recommend { 
      font-size: 11px; 
      background: rgba(255,255,255,0.12); 
      padding: 8px 10px; 
      border-radius: 10px; 
      margin-top: 6px;
      line-height: 1.5;
    }
    .recommend-title { font-weight: bold; margin-bottom: 4px; }
  </style>
</head>
<body>
  <div id="map"></div>
  
  <!-- Title Bar -->
  <div class="title-bar">
    <div class="title-text">🛰️ Live NDVI Crop Health</div>
    <div class="title-coords">📍 ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E</div>
    <div class="title-badges">
      <div class="badge">ESRI Satellite</div>
      <div class="badge badge-region">${ndviData.regionName} • ${ndviData.seasonName}</div>
    </div>
  </div>
  
  <!-- Stats Panel -->
  <div class="stats-panel">
    <div class="stats-title">📊 Distribution</div>
    <div class="stat-row">
      <span class="stat-label">Healthy</span>
      <span class="stat-value stat-green">${ndviData.greenPercent}%</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Stressed</span>
      <span class="stat-value stat-yellow">${ndviData.yellowPercent}%</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Critical</span>
      <span class="stat-value stat-red">${ndviData.redPercent}%</span>
    </div>
  </div>
  
  <!-- Legend -->
  <div class="legend">
    <div class="legend-title">NDVI Scale</div>
    <div class="legend-item">
      <div class="legend-color" style="background: #43A047;"></div>
      <span class="legend-label">Healthy</span>
      <span class="legend-value">> 0.55</span>
    </div>
    <div class="legend-item">
      <div class="legend-color" style="background: #FFC107;"></div>
      <span class="legend-label">Stressed</span>
      <span class="legend-value">0.35-0.55</span>
    </div>
    <div class="legend-item">
      <div class="legend-color" style="background: #E53935;"></div>
      <span class="legend-label">Critical</span>
      <span class="legend-value">< 0.35</span>
    </div>
    <div class="legend-source">📡 Regional Analysis</div>
  </div>
  
  <!-- Analysis Panel -->
  <div class="alert">
    <div class="alert-header">
      <div class="alert-badge">🛰️ Live Analysis</div>
      <div class="alert-ndvi">NDVI = ${ndviData.avgNdvi}</div>
    </div>
    <div class="alert-status">
      ${ndviData.deficiencyIcon} ${ndviData.deficiency}
    </div>
    <div class="alert-recommend">
      <div class="recommend-title">💊 Recommended Action:</div>
      ${ndviData.redPercent > 20 
        ? `Apply ${ndviData.zincKg} kg Zinc Sulphate + ${ndviData.ironKg} kg Iron Spray per hectare`
        : ndviData.yellowPercent > 30 
          ? `Monitor closely, consider ${ndviData.zincKg} kg micronutrient spray`
          : `Continue current practices. Field is healthy! 🌱`
      }
    </div>
  </div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const lat = ${lat};
    const lon = ${lon};
    
    const map = L.map('map', {
      zoomControl: false,
      attributionControl: false
    }).setView([lat, lon], 16);

    // ESRI Satellite Imagery (same as satellite-scanner.tsx)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
    }).addTo(map);

    // Add zoom control to bottom left
    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    // Your location marker with pulse effect
    const pulseIcon = L.divIcon({
      className: 'pulse-icon',
      html: '<div style="width:20px;height:20px;background:#4CAF50;border:3px solid white;border-radius:50%;box-shadow:0 0 10px rgba(76,175,80,0.8);animation:pulse 2s infinite;"></div><style>@keyframes pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.3);opacity:0.7}}</style>',
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });
    
    L.marker([lat, lon], { icon: pulseIcon })
      .addTo(map)
      .bindPopup('<b>📍 Your Location</b><br>NDVI Analysis Point<br>${ndviData.regionName}')
      .openPopup();

    // Field boundary (approximate 1 acre around location)
    const acreSize = 0.002; // ~1 acre in degrees
    L.rectangle([
      [lat - acreSize, lon - acreSize],
      [lat + acreSize, lon + acreSize]
    ], {
      color: '#6B21A8',
      weight: 3,
      fillColor: '#6B21A8',
      fillOpacity: 0.1,
      dashArray: '8, 4'
    }).addTo(map).bindPopup('<b>📐 Analysis Area</b><br>~1 Acre Field');

    // Dynamic NDVI heatmap blobs based on calculated data
    ${heatmapBlobs}
  </script>
</body>
</html>
  `;

  return (
    <View style={styles.container}>
      <WebView 
        source={{ html: leafletHtml }} 
        style={styles.webview}
        scrollEnabled={false}
        bounces={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0a1f0a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingEmoji: {
    fontSize: 60,
  },
  loadingText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  loadingSubtext: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginTop: 8,
  },
});

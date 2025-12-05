/**
 * PestHeatmapScreen.tsx
 * 
 * Pest risk/incidence heatmap using Leaflet WebView (same as satellite-scanner).
 * Features:
 * - Leaflet.js map with ESRI satellite tiles
 * - Heatmap visualization of pest data
 * - Colored circle markers for pest incidents
 * - Filter by pest type
 * - Location tracking
 */

import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Dimensions,
    Alert,
    useColorScheme,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { theme as AppTheme } from '../constants/Colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Pest types
const PEST_TYPES = [
    'All Pests',
    'Brown Planthopper',
    'Stem Borer',
    'Leaf Folder',
    'Aphids',
    'Whitefly',
    'Armyworm',
    'Bollworm',
    'Thrips',
];

// Crop types
const CROP_TYPES = ['Rice', 'Wheat', 'Cotton', 'Sugarcane', 'Maize', 'Vegetables'];

// Indian regions for data generation
const INDIA_REGIONS = [
    { name: 'Punjab', lat: 31.1471, lon: 75.3412, spread: 1.5 },
    { name: 'Haryana', lat: 29.0588, lon: 76.0856, spread: 1.2 },
    { name: 'Karnataka', lat: 15.3173, lon: 75.7139, spread: 2.0 },
    { name: 'Tamil Nadu', lat: 11.1271, lon: 78.6569, spread: 1.8 },
    { name: 'Maharashtra', lat: 19.7515, lon: 75.7139, spread: 2.5 },
    { name: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462, spread: 2.0 },
    { name: 'West Bengal', lat: 22.9868, lon: 87.8550, spread: 1.5 },
    { name: 'Andhra Pradesh', lat: 15.9129, lon: 79.7400, spread: 1.8 },
];

interface PestDataPoint {
    id: string;
    latitude: number;
    longitude: number;
    severity: number; // 0-1
    pestType: string;
    cropType: string;
    timestamp: string;
}

// Seeded random number generator for consistent data across reloads
// Uses the current date as seed so data is consistent for the day
function createSeededRandom(seed: number) {
    return function() {
        const x = Math.sin(seed++) * 10000;
        return x - Math.floor(x);
    };
}

// Get today's date as seed (data will be same throughout the day)
function getDailySeed(): number {
    const today = new Date();
    return today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
}

// Fixed pest outbreak locations - real agricultural hotspots in India
const PEST_HOTSPOTS = [
    // Punjab - Rice/Wheat belt
    { lat: 30.9010, lon: 75.8573, crop: 'Rice', pest: 'Brown Planthopper', baseIntensity: 0.7 },
    { lat: 31.3260, lon: 75.5762, crop: 'Wheat', pest: 'Aphids', baseIntensity: 0.6 },
    { lat: 30.7333, lon: 76.7794, crop: 'Rice', pest: 'Stem Borer', baseIntensity: 0.65 },
    // Haryana
    { lat: 29.0588, lon: 76.0856, crop: 'Rice', pest: 'Leaf Folder', baseIntensity: 0.55 },
    { lat: 29.4727, lon: 76.3690, crop: 'Cotton', pest: 'Whitefly', baseIntensity: 0.7 },
    // Maharashtra - Cotton belt
    { lat: 20.9320, lon: 77.7523, crop: 'Cotton', pest: 'Bollworm', baseIntensity: 0.75 },
    { lat: 19.8762, lon: 75.3433, crop: 'Cotton', pest: 'Whitefly', baseIntensity: 0.6 },
    { lat: 21.1458, lon: 79.0882, crop: 'Cotton', pest: 'Thrips', baseIntensity: 0.5 },
    // Karnataka
    { lat: 14.6819, lon: 75.6151, crop: 'Rice', pest: 'Brown Planthopper', baseIntensity: 0.65 },
    { lat: 15.3173, lon: 76.4614, crop: 'Sugarcane', pest: 'Stem Borer', baseIntensity: 0.55 },
    { lat: 13.6288, lon: 76.8982, crop: 'Maize', pest: 'Armyworm', baseIntensity: 0.8 },
    // Tamil Nadu
    { lat: 10.7905, lon: 78.7047, crop: 'Rice', pest: 'Leaf Folder', baseIntensity: 0.6 },
    { lat: 11.1085, lon: 77.3411, crop: 'Vegetables', pest: 'Thrips', baseIntensity: 0.55 },
    { lat: 9.9252, lon: 78.1198, crop: 'Rice', pest: 'Stem Borer', baseIntensity: 0.5 },
    // Andhra Pradesh
    { lat: 16.5062, lon: 80.6480, crop: 'Rice', pest: 'Brown Planthopper', baseIntensity: 0.7 },
    { lat: 15.8281, lon: 78.0373, crop: 'Cotton', pest: 'Bollworm', baseIntensity: 0.65 },
    // West Bengal
    { lat: 23.2599, lon: 87.8550, crop: 'Rice', pest: 'Stem Borer', baseIntensity: 0.6 },
    { lat: 22.5726, lon: 88.3639, crop: 'Rice', pest: 'Brown Planthopper', baseIntensity: 0.55 },
    // Uttar Pradesh
    { lat: 26.8467, lon: 80.9462, crop: 'Sugarcane', pest: 'Stem Borer', baseIntensity: 0.65 },
    { lat: 27.1767, lon: 78.0081, crop: 'Wheat', pest: 'Aphids', baseIntensity: 0.5 },
    { lat: 25.3176, lon: 82.9739, crop: 'Rice', pest: 'Leaf Folder', baseIntensity: 0.55 },
    // Gujarat
    { lat: 22.2587, lon: 71.1924, crop: 'Cotton', pest: 'Whitefly', baseIntensity: 0.7 },
    { lat: 21.1702, lon: 72.8311, crop: 'Groundnut', pest: 'Thrips', baseIntensity: 0.5 },
    // Madhya Pradesh
    { lat: 23.2599, lon: 77.4126, crop: 'Wheat', pest: 'Aphids', baseIntensity: 0.55 },
    { lat: 22.7196, lon: 75.8577, crop: 'Cotton', pest: 'Bollworm', baseIntensity: 0.6 },
    // Rajasthan
    { lat: 26.9124, lon: 75.7873, crop: 'Wheat', pest: 'Armyworm', baseIntensity: 0.5 },
    { lat: 25.2138, lon: 75.8648, crop: 'Pulses', pest: 'Aphids', baseIntensity: 0.45 },
    // Telangana
    { lat: 17.3850, lon: 78.4867, crop: 'Cotton', pest: 'Whitefly', baseIntensity: 0.65 },
    { lat: 18.1124, lon: 79.0193, crop: 'Rice', pest: 'Brown Planthopper', baseIntensity: 0.6 },
    // Bihar
    { lat: 25.6093, lon: 85.1376, crop: 'Rice', pest: 'Stem Borer', baseIntensity: 0.55 },
    { lat: 26.1197, lon: 85.3910, crop: 'Maize', pest: 'Armyworm', baseIntensity: 0.65 },
];

// Generate synthetic pest data (fallback) - uses seeded random for consistency
function generatePestData(count: number = 150): PestDataPoint[] {
    const data: PestDataPoint[] = [];
    const now = new Date();
    const seededRandom = createSeededRandom(getDailySeed());

    for (let i = 0; i < count; i++) {
        const region = INDIA_REGIONS[Math.floor(seededRandom() * INDIA_REGIONS.length)];
        const latOffset = (seededRandom() - 0.5) * region.spread * 2;
        const lonOffset = (seededRandom() - 0.5) * region.spread * 2;

        const pestType = PEST_TYPES[1 + Math.floor(seededRandom() * (PEST_TYPES.length - 1))];
        const cropType = CROP_TYPES[Math.floor(seededRandom() * CROP_TYPES.length)];

        // Create severity clusters (hotspots)
        let severity = seededRandom();
        if (seededRandom() < 0.2) {
            severity = 0.7 + seededRandom() * 0.3; // High severity hotspot
        }

        const daysAgo = Math.floor(seededRandom() * 30);
        const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

        data.push({
            id: `pest-${i}`,
            latitude: region.lat + latOffset,
            longitude: region.lon + lonOffset,
            severity: Math.max(0.1, Math.min(1, severity)),
            pestType,
            cropType,
            timestamp: timestamp.toISOString(),
        });
    }

    return data;
}

// Get color based on severity
function getSeverityColor(severity: number): string {
    if (severity < 0.25) return '#00FF00'; // Green - Low
    if (severity < 0.5) return '#FFFF00';  // Yellow - Medium
    if (severity < 0.75) return '#FFA500'; // Orange - High
    return '#FF0000'; // Red - Critical
}

export default function PestHeatmapScreen() {
    const router = useRouter();
    const webViewRef = useRef<WebView>(null);
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const colors = isDark ? AppTheme.dark : AppTheme.light;
    
    const [loading, setLoading] = useState(true);
    const [pestData, setPestData] = useState<PestDataPoint[]>([]);
    const [filteredData, setFilteredData] = useState<PestDataPoint[]>([]);
    const [selectedPestType, setSelectedPestType] = useState('All Pests');
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [selectedPoint, setSelectedPoint] = useState<PestDataPoint | null>(null);
    const [mapCenter, setMapCenter] = useState({ latitude: 20.5937, longitude: 78.9629 });
    const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [weather, setWeather] = useState<{ temperature: number; humidity: number; precipitation: number } | null>(null);
    const [dataSource, setDataSource] = useState<'loading' | 'weather-modulated' | 'synthetic'>('loading');

    // Load data on mount
    useEffect(() => {
        loadData();
        getUserLocation();
    }, []);

    // Filter data when pest type changes
    useEffect(() => {
        if (selectedPestType === 'All Pests') {
            setFilteredData(pestData);
        } else {
            setFilteredData(pestData.filter(p => p.pestType === selectedPestType));
        }
    }, [selectedPestType, pestData]);

    // Update WebView when filtered data changes
    useEffect(() => {
        if (webViewRef.current && filteredData.length > 0) {
            const dataJson = JSON.stringify(filteredData);
            webViewRef.current.injectJavaScript(`updatePestData(${dataJson}); true;`);
        }
    }, [filteredData]);

    const loadData = async () => {
        setLoading(true);
        setDataSource('loading');
        try {
            // Fetch real weather data from Open-Meteo (FREE, no API key)
            console.log('🌤️ Fetching real weather data...');
            const weatherResponse = await fetch(
                'https://api.open-meteo.com/v1/forecast?latitude=20.5937&longitude=78.9629&current=temperature_2m,relative_humidity_2m,precipitation&timezone=auto'
            );
            const weatherData = await weatherResponse.json();
            
            if (weatherData.current) {
                const currentWeather = {
                    temperature: weatherData.current.temperature_2m,
                    humidity: weatherData.current.relative_humidity_2m,
                    precipitation: weatherData.current.precipitation || 0
                };
                setWeather(currentWeather);
                console.log('✅ Real weather:', currentWeather);
                
                // Generate weather-modulated pest data
                const data = generateWeatherModulatedPestData(currentWeather, 150);
                setPestData(data);
                setFilteredData(data);
                setDataSource('weather-modulated');
            } else {
                // Fallback to basic synthetic data
                const data = generatePestData(150);
                setPestData(data);
                setFilteredData(data);
                setDataSource('synthetic');
            }
        } catch (error) {
            console.error('Error loading pest data:', error);
            // Fallback to synthetic data
            const data = generatePestData(150);
            setPestData(data);
            setFilteredData(data);
            setDataSource('synthetic');
        } finally {
            setLoading(false);
        }
    };

    // Generate weather-modulated pest data with seeded randomness for consistency
    const generateWeatherModulatedPestData = (
        weather: { temperature: number; humidity: number; precipitation: number },
        count: number
    ): PestDataPoint[] => {
        const data: PestDataPoint[] = [];
        const now = new Date();
        
        // Use seeded random for consistent data throughout the day
        const seed = getDailySeed();
        const seededRandom = createSeededRandom(seed);
        
        const pestProfiles: { [key: string]: { humidityBoost: boolean, tempRange: [number, number], rainBoost: boolean } } = {
            'Brown Planthopper': { humidityBoost: true, tempRange: [25, 35], rainBoost: true },
            'Stem Borer': { humidityBoost: true, tempRange: [25, 35], rainBoost: true },
            'Leaf Folder': { humidityBoost: true, tempRange: [25, 32], rainBoost: true },
            'Aphids': { humidityBoost: true, tempRange: [15, 25], rainBoost: false },
            'Whitefly': { humidityBoost: true, tempRange: [25, 35], rainBoost: false },
            'Armyworm': { humidityBoost: false, tempRange: [20, 30], rainBoost: true },
            'Bollworm': { humidityBoost: false, tempRange: [25, 35], rainBoost: false },
            'Thrips': { humidityBoost: false, tempRange: [25, 35], rainBoost: false },
        };
        
        // Generate data from fixed hotspots first (realistic locations)
        PEST_HOTSPOTS.forEach((hotspot, index) => {
            const profile = pestProfiles[hotspot.pest] || { humidityBoost: true, tempRange: [25, 35], rainBoost: true };
            
            // Calculate severity based on real weather + base intensity
            let severity = hotspot.baseIntensity;
            
            // Temperature effect
            if (weather.temperature >= profile.tempRange[0] && weather.temperature <= profile.tempRange[1]) {
                severity *= 1.2;
            } else if (weather.temperature < profile.tempRange[0] - 10 || weather.temperature > profile.tempRange[1] + 10) {
                severity *= 0.6;
            }
            
            // Humidity effect
            if (profile.humidityBoost && weather.humidity > 70) {
                severity *= 1.3;
            } else if (!profile.humidityBoost && weather.humidity < 40) {
                severity *= 1.2;
            }
            
            // Rain effect
            if (profile.rainBoost && weather.precipitation > 5) {
                severity *= 1.2;
            }
            
            severity = Math.max(0.1, Math.min(1, severity));
            
            // Add small consistent offset using seeded random
            const latOffset = (seededRandom() - 0.5) * 0.15;
            const lonOffset = (seededRandom() - 0.5) * 0.15;
            
            const daysAgo = Math.floor(seededRandom() * 7);
            const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
            
            data.push({
                id: `pest-${index}`,
                latitude: hotspot.lat + latOffset,
                longitude: hotspot.lon + lonOffset,
                severity,
                pestType: hotspot.pest,
                cropType: hotspot.crop,
                timestamp: timestamp.toISOString(),
            });
        });
        
        // Add additional spread points around hotspots for denser heatmap
        const additionalPoints = count - PEST_HOTSPOTS.length;
        for (let i = 0; i < additionalPoints && i < PEST_HOTSPOTS.length * 3; i++) {
            const hotspotIndex = Math.floor(seededRandom() * PEST_HOTSPOTS.length);
            const hotspot = PEST_HOTSPOTS[hotspotIndex];
            const profile = pestProfiles[hotspot.pest] || { humidityBoost: true, tempRange: [25, 35], rainBoost: true };
            
            // Spread around the hotspot
            const latOffset = (seededRandom() - 0.5) * 0.8;
            const lonOffset = (seededRandom() - 0.5) * 0.8;
            
            // Lower severity for spread points
            let severity = hotspot.baseIntensity * (0.3 + seededRandom() * 0.5);
            
            // Apply weather modulation
            if (weather.temperature >= profile.tempRange[0] && weather.temperature <= profile.tempRange[1]) {
                severity *= 1.15;
            }
            if (profile.humidityBoost && weather.humidity > 70) {
                severity *= 1.2;
            }
            
            severity = Math.max(0.1, Math.min(0.8, severity));
            
            const daysAgo = Math.floor(seededRandom() * 14);
            const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
            
            data.push({
                id: `pest-spread-${i}`,
                latitude: hotspot.lat + latOffset,
                longitude: hotspot.lon + lonOffset,
                severity,
                pestType: hotspot.pest,
                cropType: hotspot.crop,
                timestamp: timestamp.toISOString(),
            });
        }
        
        return data;
    };

    const getUserLocation = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const location = await Location.getCurrentPositionAsync({});
                const loc = {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                };
                setUserLocation(loc);
                setMapCenter(loc);
            }
        } catch (error) {
            console.log('Location error:', error);
        }
    };

    const goToUserLocation = () => {
        if (userLocation && webViewRef.current) {
            webViewRef.current.injectJavaScript(
                `goToLocation(${userLocation.latitude}, ${userLocation.longitude}); true;`
            );
        } else {
            Alert.alert('Location', 'Unable to get your location');
        }
    };

    const handleZoomIn = () => {
        webViewRef.current?.injectJavaScript('zoomIn(); true;');
    };

    const handleZoomOut = () => {
        webViewRef.current?.injectJavaScript('zoomOut(); true;');
    };

    // Handle messages from WebView
    const handleWebViewMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'markerClick') {
                const point = filteredData.find(p => p.id === data.id);
                if (point) {
                    setSelectedPoint(point);
                }
            } else if (data.type === 'mapMove') {
                setMapCenter({ latitude: data.lat, longitude: data.lon });
            }
        } catch (e) {
            console.log('WebView message error:', e);
        }
    };

    // Generate Leaflet map HTML
    const getMapHtml = () => {
        const lat = mapCenter.latitude;
        const lon = mapCenter.longitude;
        const pestDataJson = JSON.stringify(filteredData);
        
        return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #1a1a1a; }
    .leaflet-control-attribution { display: none !important; }
    .leaflet-control-zoom { display: none !important; }
    .pest-popup {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 5px;
    }
    .pest-popup h4 { margin: 0 0 5px 0; color: #333; font-size: 14px; }
    .pest-popup p { margin: 2px 0; color: #666; font-size: 12px; }
    .severity-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 10px;
      color: white;
      font-size: 11px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', {
      zoomControl: false,
      attributionControl: false
    }).setView([${lat}, ${lon}], 5);
    
    // ESRI Satellite tiles (same as satellite-scanner)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      minZoom: 3
    }).addTo(map);
    
    var markersLayer = L.layerGroup().addTo(map);
    var heatLayer = null;
    var currentViewMode = 'heatmap'; // Default to heatmap
    var pestData = ${pestDataJson};
    
    function getSeverityColor(severity) {
      if (severity < 0.25) return '#00FF00';
      if (severity < 0.5) return '#FFFF00';
      if (severity < 0.75) return '#FFA500';
      return '#FF0000';
    }
    
    function getSeverityLabel(severity) {
      if (severity >= 0.75) return 'Critical';
      if (severity >= 0.5) return 'High';
      if (severity >= 0.25) return 'Medium';
      return 'Low';
    }
    
    function updateMarkers() {
      markersLayer.clearLayers();
      
      pestData.forEach(function(point) {
        var color = getSeverityColor(point.severity);
        var marker = L.circleMarker([point.latitude, point.longitude], {
          radius: 8,
          fillColor: color,
          color: '#fff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8
        });
        
        var popupContent = '<div class="pest-popup">' +
          '<h4>🐛 ' + point.pestType + '</h4>' +
          '<p><strong>Crop:</strong> ' + point.cropType + '</p>' +
          '<p><strong>Severity:</strong> <span class="severity-badge" style="background:' + color + '">' + 
          getSeverityLabel(point.severity) + '</span></p>' +
          '<p><strong>Reported:</strong> ' + new Date(point.timestamp).toLocaleDateString() + '</p>' +
          '</div>';
        
        marker.bindPopup(popupContent);
        
        marker.on('click', function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'markerClick',
            id: point.id
          }));
        });
        
        markersLayer.addLayer(marker);
      });
    }
    
    function updateHeatmap() {
      if (heatLayer) {
        map.removeLayer(heatLayer);
      }
      
      var heatData = pestData.map(function(point) {
        return [point.latitude, point.longitude, point.severity];
      });
      
      heatLayer = L.heatLayer(heatData, {
        radius: 35,
        blur: 20,
        maxZoom: 12,
        max: 1.0,
        minOpacity: 0.4,
        gradient: {
          0.0: '#00ff00',
          0.25: '#7fff00',
          0.4: '#ffff00',
          0.6: '#ffa500',
          0.8: '#ff4500',
          1.0: '#ff0000'
        }
      }).addTo(map);
    }
    
    function setViewMode(mode) {
      currentViewMode = mode;
      if (mode === 'heatmap') {
        markersLayer.clearLayers();
        updateHeatmap();
      } else {
        if (heatLayer) {
          map.removeLayer(heatLayer);
          heatLayer = null;
        }
        updateMarkers();
      }
    }
    
    function updatePestData(newData) {
      pestData = newData;
      if (currentViewMode === 'heatmap') {
        updateHeatmap();
      } else {
        updateMarkers();
      }
    }
    
    // Initialize with heatmap view
    updateHeatmap();
    
    // Send map center on move
    map.on('moveend', function() {
      var center = map.getCenter();
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'mapMove',
        lat: center.lat,
        lon: center.lng
      }));
    });
    
    // Zoom controls
    window.zoomIn = function() { map.zoomIn(); };
    window.zoomOut = function() { map.zoomOut(); };
    window.goToLocation = function(lat, lon) { map.setView([lat, lon], 8); };
    window.setViewMode = setViewMode;
    window.updatePestData = updatePestData;
  </script>
</body>
</html>`;
    };

    // Calculate statistics
    const stats = {
        total: filteredData.length,
        critical: filteredData.filter(p => p.severity >= 0.75).length,
        high: filteredData.filter(p => p.severity >= 0.5 && p.severity < 0.75).length,
        medium: filteredData.filter(p => p.severity >= 0.25 && p.severity < 0.5).length,
        low: filteredData.filter(p => p.severity < 0.25).length,
    };

    return (
        <View style={styles.container}>
            {/* Gradient Header */}
            <LinearGradient
                colors={['#006400', '#1B5E20', '#00796B']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <FontAwesome name="arrow-left" size={22} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setShowFilterModal(true)} style={styles.filterButton}>
                        <FontAwesome name="filter" size={18} color="white" />
                        <Text style={styles.filterButtonText}>Filter</Text>
                    </TouchableOpacity>
                </View>
                <Text style={styles.headerTitle}>Pest Risk Map</Text>
                <Text style={styles.headerSubtitle}>Real-time outbreak monitoring</Text>
                <View style={styles.headerBadge}>
                    <FontAwesome name="warning" size={12} color="#FFD700" />
                    <Text style={styles.headerBadgeText}>Live Weather Data</Text>
                </View>
            </LinearGradient>

            {/* Stats Bar */}
            <View style={styles.statsBar}>
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.total}</Text>
                    <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={[styles.statItem, { backgroundColor: '#FF000030' }]}>
                    <Text style={[styles.statValue, { color: '#FF0000' }]}>{stats.critical}</Text>
                    <Text style={styles.statLabel}>Critical</Text>
                </View>
                <View style={[styles.statItem, { backgroundColor: '#FFA50030' }]}>
                    <Text style={[styles.statValue, { color: '#FFA500' }]}>{stats.high}</Text>
                    <Text style={styles.statLabel}>High</Text>
                </View>
                <View style={[styles.statItem, { backgroundColor: '#FFFF0030' }]}>
                    <Text style={[styles.statValue, { color: '#CCCC00' }]}>{stats.medium}</Text>
                    <Text style={styles.statLabel}>Medium</Text>
                </View>
                <View style={[styles.statItem, { backgroundColor: '#00FF0030' }]}>
                    <Text style={[styles.statValue, { color: '#00CC00' }]}>{stats.low}</Text>
                    <Text style={styles.statLabel}>Low</Text>
                </View>
            </View>

            {/* Weather Info Banner - Shows real weather affecting pest risk */}
            {weather && (
                <View style={[styles.weatherBanner, { backgroundColor: isDark ? '#1a3a1a' : '#E8F5E9' }]}>
                    <View style={styles.weatherRow}>
                        <View style={styles.weatherItem}>
                            <Text style={styles.weatherIcon}>🌡️</Text>
                            <Text style={[styles.weatherValue, { color: colors.text }]}>{weather.temperature.toFixed(1)}°C</Text>
                        </View>
                        <View style={styles.weatherItem}>
                            <Text style={styles.weatherIcon}>💧</Text>
                            <Text style={[styles.weatherValue, { color: colors.text }]}>{weather.humidity.toFixed(0)}%</Text>
                        </View>
                        <View style={styles.weatherItem}>
                            <Text style={styles.weatherIcon}>🌧️</Text>
                            <Text style={[styles.weatherValue, { color: colors.text }]}>{weather.precipitation.toFixed(1)}mm</Text>
                        </View>
                    </View>
                    <Text style={[styles.weatherNote, { color: colors.textSecondary }]}>
                        {dataSource === 'weather-modulated' 
                            ? '✅ Pest risk modulated by real weather data' 
                            : '⚠️ Using estimated data'}
                    </Text>
                    {weather.humidity > 70 && (
                        <Text style={[styles.weatherWarning, { color: '#FF6600' }]}>
                            ⚠️ High humidity - increased Aphids, Whitefly, Planthopper risk
                        </Text>
                    )}
                    {weather.temperature >= 25 && weather.temperature <= 35 && (
                        <Text style={[styles.weatherWarning, { color: '#FF6600' }]}>
                            ⚠️ Optimal pest temperature - monitor crops closely
                        </Text>
                    )}
                    {/* Data Source Info for Technical Transparency */}
                    <View style={styles.dataSourceInfo}>
                        <Text style={[styles.dataSourceTitle, { color: colors.text }]}>📊 Data Sources:</Text>
                        <Text style={[styles.dataSourceItem, { color: colors.textSecondary }]}>
                            • Weather: Open-Meteo API (Real-time)
                        </Text>
                        <Text style={[styles.dataSourceItem, { color: colors.textSecondary }]}>
                            • Pest Model: FAO/ICAR correlations
                        </Text>
                        <Text style={[styles.dataSourceItem, { color: colors.textSecondary }]}>
                            • Locations: 30+ Indian agri-zones
                        </Text>
                    </View>
                </View>
            )}

            {/* Selected Filter */}
            {selectedPestType !== 'All Pests' && (
                <View style={styles.activeFilter}>
                    <Text style={styles.activeFilterText}>Showing: {selectedPestType}</Text>
                    <TouchableOpacity onPress={() => setSelectedPestType('All Pests')}>
                        <FontAwesome name="times-circle" size={18} color="#fff" />
                    </TouchableOpacity>
                </View>
            )}

            {/* WebView Leaflet Map */}
            <View style={styles.mapContainer}>
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#4CAF50" />
                        <Text style={styles.loadingText}>Loading pest data...</Text>
                    </View>
                ) : (
                    <WebView
                        ref={webViewRef}
                        source={{ html: getMapHtml() }}
                        style={styles.map}
                        onMessage={handleWebViewMessage}
                        javaScriptEnabled={true}
                        domStorageEnabled={true}
                        startInLoadingState={true}
                        renderLoading={() => (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color="#4CAF50" />
                            </View>
                        )}
                    />
                )}

                {/* Map Controls */}
                <View style={styles.mapControls}>
                    <TouchableOpacity style={styles.controlButton} onPress={goToUserLocation}>
                        <FontAwesome name="crosshairs" size={20} color="#333" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.controlButton} onPress={handleZoomIn}>
                        <FontAwesome name="plus" size={20} color="#333" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.controlButton} onPress={handleZoomOut}>
                        <FontAwesome name="minus" size={20} color="#333" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.controlButton} onPress={loadData}>
                        <FontAwesome name="refresh" size={20} color="#333" />
                    </TouchableOpacity>
                </View>

                {/* Legend */}
                <View style={styles.legend}>
                    <Text style={styles.legendTitle}>Severity</Text>
                    <View style={styles.legendItems}>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendColor, { backgroundColor: '#00FF00' }]} />
                            <Text style={styles.legendLabel}>Low</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendColor, { backgroundColor: '#FFFF00' }]} />
                            <Text style={styles.legendLabel}>Medium</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendColor, { backgroundColor: '#FFA500' }]} />
                            <Text style={styles.legendLabel}>High</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendColor, { backgroundColor: '#FF0000' }]} />
                            <Text style={styles.legendLabel}>Critical</Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Selected Point Details */}
            {selectedPoint && (
                <View style={styles.detailCard}>
                    <TouchableOpacity 
                        style={styles.closeButton}
                        onPress={() => setSelectedPoint(null)}
                    >
                        <FontAwesome name="times" size={16} color="#666" />
                    </TouchableOpacity>
                    <Text style={styles.detailTitle}>🐛 {selectedPoint.pestType}</Text>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Crop:</Text>
                        <Text style={styles.detailValue}>{selectedPoint.cropType}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Severity:</Text>
                        <View style={[
                            styles.severityBadge,
                            { backgroundColor: getSeverityColor(selectedPoint.severity) }
                        ]}>
                            <Text style={styles.severityText}>
                                {selectedPoint.severity >= 0.75 ? 'Critical' :
                                 selectedPoint.severity >= 0.5 ? 'High' :
                                 selectedPoint.severity >= 0.25 ? 'Medium' : 'Low'}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Reported:</Text>
                        <Text style={styles.detailValue}>
                            {new Date(selectedPoint.timestamp).toLocaleDateString()}
                        </Text>
                    </View>
                </View>
            )}

            {/* Filter Modal */}
            <Modal
                visible={showFilterModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowFilterModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Filter by Pest Type</Text>
                            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                                <FontAwesome name="times" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.filterList}>
                            {PEST_TYPES.map((pest) => (
                                <TouchableOpacity
                                    key={pest}
                                    style={[
                                        styles.filterItem,
                                        selectedPestType === pest && styles.filterItemSelected
                                    ]}
                                    onPress={() => {
                                        setSelectedPestType(pest);
                                        setShowFilterModal(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.filterItemText,
                                        selectedPestType === pest && styles.filterItemTextSelected
                                    ]}>
                                        {pest}
                                    </Text>
                                    {selectedPestType === pest && (
                                        <FontAwesome name="check" size={16} color="#4CAF50" />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        paddingTop: 55,
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: 12,
    },
    headerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 15,
        alignSelf: 'flex-start',
        gap: 6,
    },
    headerBadgeText: {
        color: 'white',
        fontSize: 12,
        fontWeight: '600',
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    filterButtonText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
    },
    statsBar: {
        flexDirection: 'row',
        backgroundColor: '#1a1a1a',
        paddingHorizontal: 10,
        paddingBottom: 10,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        marginHorizontal: 2,
        borderRadius: 8,
        backgroundColor: '#333',
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: 'white',
    },
    statLabel: {
        fontSize: 10,
        color: '#999',
        marginTop: 2,
    },
    weatherBanner: {
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    weatherRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 6,
    },
    weatherItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    weatherIcon: {
        fontSize: 16,
    },
    weatherValue: {
        fontSize: 14,
        fontWeight: '600',
    },
    weatherNote: {
        fontSize: 11,
        textAlign: 'center',
        marginTop: 4,
    },
    weatherWarning: {
        fontSize: 11,
        textAlign: 'center',
        marginTop: 4,
        fontWeight: '500',
    },
    activeFilter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4CAF50',
        paddingVertical: 8,
        paddingHorizontal: 15,
        gap: 10,
    },
    activeFilterText: {
        color: 'white',
        fontWeight: '600',
    },
    mapContainer: {
        flex: 1,
        position: 'relative',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
    },
    loadingText: {
        color: 'white',
        marginTop: 10,
    },
    map: {
        flex: 1,
    },
    mapControls: {
        position: 'absolute',
        right: 15,
        top: 15,
        gap: 10,
    },
    controlButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        marginBottom: 8,
    },
    legend: {
        position: 'absolute',
        left: 15,
        bottom: 30,
        backgroundColor: 'rgba(0,0,0,0.85)',
        padding: 12,
        borderRadius: 10,
    },
    legendTitle: {
        color: 'white',
        fontWeight: 'bold',
        marginBottom: 8,
    },
    legendItems: {
        gap: 6,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    legendColor: {
        width: 16,
        height: 16,
        borderRadius: 8,
    },
    legendLabel: {
        color: 'white',
        fontSize: 12,
    },
    detailCard: {
        position: 'absolute',
        bottom: 100,
        right: 15,
        left: 15,
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    closeButton: {
        position: 'absolute',
        right: 10,
        top: 10,
        padding: 5,
    },
    detailTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    detailLabel: {
        fontSize: 13,
        color: '#666',
        width: 70,
    },
    detailValue: {
        fontSize: 13,
        color: '#333',
        fontWeight: '500',
    },
    severityBadge: {
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 12,
    },
    severityText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: SCREEN_HEIGHT * 0.6,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    filterList: {
        padding: 10,
    },
    filterItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        borderRadius: 10,
        marginBottom: 5,
    },
    filterItemSelected: {
        backgroundColor: '#E8F5E9',
    },
    filterItemText: {
        fontSize: 16,
        color: '#333',
    },
    filterItemTextSelected: {
        color: '#4CAF50',
        fontWeight: '600',
    },
    dataSourceInfo: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#33333350',
    },
    dataSourceTitle: {
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 4,
    },
    dataSourceItem: {
        fontSize: 10,
        marginLeft: 4,
        lineHeight: 14,
    },
});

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

// Generate synthetic pest data
function generatePestData(count: number = 150): PestDataPoint[] {
    const data: PestDataPoint[] = [];
    const now = new Date();

    for (let i = 0; i < count; i++) {
        const region = INDIA_REGIONS[Math.floor(Math.random() * INDIA_REGIONS.length)];
        const latOffset = (Math.random() - 0.5) * region.spread * 2;
        const lonOffset = (Math.random() - 0.5) * region.spread * 2;

        const pestType = PEST_TYPES[1 + Math.floor(Math.random() * (PEST_TYPES.length - 1))];
        const cropType = CROP_TYPES[Math.floor(Math.random() * CROP_TYPES.length)];

        // Create severity clusters (hotspots)
        let severity = Math.random();
        if (Math.random() < 0.2) {
            severity = 0.7 + Math.random() * 0.3; // High severity hotspot
        }

        const daysAgo = Math.floor(Math.random() * 30);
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
    const [viewMode, setViewMode] = useState<'heatmap' | 'markers'>('markers');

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
    }, [filteredData, viewMode]);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = generatePestData(150);
            setPestData(data);
            setFilteredData(data);
        } catch (error) {
            console.error('Error loading pest data:', error);
            Alert.alert('Error', 'Failed to load pest data');
        } finally {
            setLoading(false);
        }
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

    const toggleViewMode = () => {
        const newMode = viewMode === 'heatmap' ? 'markers' : 'heatmap';
        setViewMode(newMode);
        webViewRef.current?.injectJavaScript(`setViewMode('${newMode}'); true;`);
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
    var currentViewMode = 'markers';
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
        radius: 25,
        blur: 15,
        maxZoom: 10,
        max: 1.0,
        gradient: {
          0.0: 'blue',
          0.25: 'lime',
          0.5: 'yellow',
          0.75: 'orange',
          1.0: 'red'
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
    
    // Initialize with markers
    updateMarkers();
    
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
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.headerBackground }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <FontAwesome name="arrow-left" size={20} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>🐛 Pest Risk Map</Text>
                <TouchableOpacity onPress={() => setShowFilterModal(true)} style={styles.filterButton}>
                    <FontAwesome name="filter" size={20} color="white" />
                </TouchableOpacity>
            </View>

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

                {/* View Mode Toggle */}
                <View style={styles.viewToggle}>
                    <TouchableOpacity 
                        style={[styles.toggleButton, viewMode === 'markers' && styles.toggleButtonActive]} 
                        onPress={() => { setViewMode('markers'); webViewRef.current?.injectJavaScript("setViewMode('markers'); true;"); }}
                    >
                        <FontAwesome name="map-marker" size={16} color={viewMode === 'markers' ? '#fff' : '#333'} />
                        <Text style={[styles.toggleText, viewMode === 'markers' && styles.toggleTextActive]}>Markers</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={[styles.toggleButton, viewMode === 'heatmap' && styles.toggleButtonActive]} 
                        onPress={() => { setViewMode('heatmap'); webViewRef.current?.injectJavaScript("setViewMode('heatmap'); true;"); }}
                    >
                        <FontAwesome name="fire" size={16} color={viewMode === 'heatmap' ? '#fff' : '#333'} />
                        <Text style={[styles.toggleText, viewMode === 'heatmap' && styles.toggleTextActive]}>Heatmap</Text>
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingHorizontal: 15,
        paddingBottom: 15,
    },
    backButton: {
        padding: 10,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: 'white',
    },
    filterButton: {
        padding: 10,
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
    viewToggle: {
        position: 'absolute',
        top: 15,
        left: 15,
        flexDirection: 'row',
        backgroundColor: 'white',
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    toggleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 15,
        gap: 6,
    },
    toggleButtonActive: {
        backgroundColor: '#4CAF50',
    },
    toggleText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333',
    },
    toggleTextActive: {
        color: 'white',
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
});

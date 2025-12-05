import React, { useState, useEffect } from 'react';
import { StyleSheet, ScrollView, View, Text, TouchableOpacity, ActivityIndicator, RefreshControl, useColorScheme } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import LanguageToggle from '../components/LanguageToggle';
import Narrator from '../components/Narrator';
import { theme as AppTheme } from '../constants/Colors';

interface IrrigationData {
  prediction: number;
  farm_area?: number;
  soil_type?: string;
  crop_type?: string;
  weather_condition?: string;
  moisture_change_percent?: number;
  soil_temperature_c?: number;
}

interface WeatherData {
  rainfall_mm: number;
  rainfall_forecast: number[];
  temperature: number;
}

interface SensorData {
  temperature: number;
  humidity: number;
  soil_moisture_raw: number;
  soil_moisture_percent: number;
  timestamp: string;
  predicted_irrigation_mm_day: number;
  prediction_message: string;
}

export default function IrrigationScreen() {
  console.log('🎬 IrrigationScreen COMPONENT MOUNTED');
  
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? AppTheme.dark : AppTheme.light;
  
  const [language, setLanguage] = useState<'en' | 'hi' | 'kn'>('en');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [location, setLocation] = useState({ latitude: 0, longitude: 0 });
  const [prediction, setPrediction] = useState<IrrigationData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [sensors, setSensors] = useState<SensorData>({
    temperature: 0,
    humidity: 0,
    soil_moisture_raw: 0,
    soil_moisture_percent: 0,
    timestamp: '',
    predicted_irrigation_mm_day: 0,
    prediction_message: 'Loading...',
  });
  const [farmAreaGuntha, setFarmAreaGuntha] = useState(20); // gunthas (Karnataka unit)
  const [pumpHP, setPumpHP] = useState(5); // horsepower
  const [soilType, setSoilType] = useState('loam');
  const [cropType, setCropType] = useState('wheat');
  const [weatherCondition, setWeatherCondition] = useState('sunny');
  const router = useRouter();

  // Trilingual helper
  const t = (en: string, hi: string, kn: string) => {
    if (language === 'hi') return hi;
    if (language === 'kn') return kn;
    return en;
  };

  const cycleLanguage = (current: 'en' | 'hi' | 'kn') => {
    if (current === 'en') return 'hi';
    if (current === 'hi') return 'kn';
    return 'en';
  };

  // Narrator text
  const narratorText = t(
    'Irrigation Management. AI-powered irrigation recommendations based on your farm size, pump capacity, and current weather conditions.',
    'सिंचाई प्रबंधन। आपके खेत के आकार, पंप क्षमता और मौसम के आधार पर एआई सिंचाई सिफारिशें।',
    'ನೀರಾವರಿ ನಿರ್ವಹಣೆ. ನಿಮ್ಮ ಕೃಷಿ ಗಾತ್ರ, ಪಂಪ್ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ಹವಾಮಾನದ ಆಧಾರದ ಮೇಲೆ AI ನೀರಾವರಿ ಶಿಫಾರಸುಗಳು.'
  );

  // Reload data whenever screen comes into focus (e.g., returning from settings)
  useFocusEffect(
    React.useCallback(() => {
      console.log('👁️ Screen focused - reloading location data');
      loadData();
    }, [])
  );

  // Fetch sensor data from API
  const fetchSensorDataFromAPI = async () => {
    console.log('📡 Fetching sensor data from API...');
    try {
      const response = await fetch('https://irrigation.khray.tech/sensor', {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Sensor API error: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('📡 Sensor API response:', result);
      
      if (result.status === 'ok' && result.data) {
        setSensors(result.data);
        // Also update prediction from sensor data
        setPrediction(prev => ({
          ...prev,
          prediction: result.data.predicted_irrigation_mm_day,
          farm_area: farmAreaGuntha,
          soil_type: soilType,
          crop_type: cropType,
          weather_condition: weatherCondition,
        }) as IrrigationData);
        console.log('✅ Sensor data updated:', result.data);
      }
    } catch (error) {
      console.error('❌ Error fetching sensor data:', error);
    }
  };

  // Poll sensor data every 10 seconds
  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;

    console.log('🔄 Starting sensor polling every 10 seconds');
    fetchSensorDataFromAPI(); // First call immediately
    interval = setInterval(fetchSensorDataFromAPI, 10000); // Then every 10 seconds

    return () => {
      if (interval) {
        console.log('🛑 Stopping sensor polling');
        clearInterval(interval);
      }
    };
  }, []);

  const loadData = async () => {
    console.log('📂 loadData() STARTED');
    try {
      // Load farm settings from onboarding
      const farmArea = await AsyncStorage.getItem('farmArea');
      const pumpCapacity = await AsyncStorage.getItem('pumpHP');
      if (farmArea) setFarmAreaGuntha(parseInt(farmArea));
      if (pumpCapacity) setPumpHP(parseFloat(pumpCapacity));
      
      // Load location from onboarding
      console.log('🔍 Checking AsyncStorage for userLocation...');
      const locationData = await AsyncStorage.getItem('userLocation');
      console.log('📍 Location data from storage:', locationData);
      
      if (locationData) {
        const loc = JSON.parse(locationData);
        console.log('✅ Parsed location:', loc);
        
        if (loc.latitude && loc.longitude) {
          console.log('✅ Valid lat/lon found:', loc.latitude, loc.longitude);
          setLocation({ latitude: loc.latitude, longitude: loc.longitude });
          
          console.log('🌤️ Calling fetchWeatherData...');
          await fetchWeatherData(loc.latitude, loc.longitude);
          
          console.log('🤖 fetchPrediction will be called by useEffect polling');
        } else {
          console.warn('⚠️ Location data missing lat/lon:', loc);
        }
      } else {
        console.warn('⚠️ No location data in AsyncStorage');
      }
    } catch (error) {
      console.error('❌ Error in loadData:', error);
    } finally {
      console.log('✅ loadData() FINISHED - setting loading to false');
      setLoading(false);
    }
  };

  const fetchWeatherData = async (lat: number, lon: number) => {
    try {
      const API_KEY = '621d7c086ae047d986b130318250412';
      
      const response = await fetch(
        `https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${lat},${lon}&days=4&aqi=no`
      );
      const data = await response.json();
      
      console.log('WeatherAPI Full Response:', data);
      
      // Get today's TOTAL rainfall so far (accumulated)
      const todayRainfall = data.forecast?.forecastday[0]?.day?.totalprecip_mm || 0;
      
      setWeather({
        rainfall_mm: todayRainfall,  // Today's accumulated rainfall, not current rate
        rainfall_forecast: [
          data.forecast?.forecastday[1]?.day?.totalprecip_mm || 0,
          data.forecast?.forecastday[2]?.day?.totalprecip_mm || 0,
          data.forecast?.forecastday[3]?.day?.totalprecip_mm || 0,
        ],
        temperature: data.current?.temp_c || 0,
      });
    } catch (error) {
      console.error('Error fetching weather:', error);
    }
  };

  const fetchPrediction = async (lat: number, lon: number) => {
    console.log('═══════════════════════════════════════');
    console.log('🚀 STEP 1: Starting fetchPrediction');
    console.log('Latitude:', lat);
    console.log('Longitude:', lon);
    
    try {
      console.log('📊 STEP 2: Checking current data');
      console.log('Sensors data:', sensors);
      
      // Production API endpoint with correct parameters
      const API_URL = 'https://irrigation.khray.tech/predict';
      console.log('🌐 STEP 3: Preparing API call');
      console.log('API URL:', API_URL);
      
      const url = `${API_URL}?latitude=${lat}&longitude=${lon}&soil_moisture_percent=${sensors.soil_moisture_percent}&soil_temperature_c=${sensors.temperature}`;
      
      console.log('🌾 STEP 4: Full URL with parameters:');
      console.log(url);
      console.log('Parameters:', {
        latitude: lat,
        longitude: lon,
        soil_moisture_percent: sensors.soil_moisture_percent,
        soil_temperature_c: sensors.temperature
      });
      
      console.log('📡 STEP 5: Making POST request...');
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
        },
      });
      
      console.log('📥 STEP 6: Response received');
      console.log('Response status:', response.status);
      console.log('Response OK?:', response.ok);
      
      if (!response.ok) {
        console.error('❌ Response not OK!');
        console.error('Status:', response.status);
        console.error('Status Text:', response.statusText);
        throw new Error(`API error: ${response.status} - ${response.statusText}`);
      }
      
      console.log('🔍 STEP 7: Parsing JSON response...');
      const data = await response.json();
      console.log('✅ STEP 8: Response data:', JSON.stringify(data, null, 2));
      
      console.log('💾 STEP 9: Setting prediction state...');
      setPrediction({
        prediction: data.predicted_irrigation_mm_day,
        farm_area: farmAreaGuntha,
        soil_type: soilType,
        crop_type: cropType,
        weather_condition: weatherCondition,
        moisture_change_percent: data.soil_moisture_percent,
        soil_temperature_c: data.soil_temperature_c,
      });
      console.log('✅ SUCCESS: Prediction updated with value:', data.predicted_irrigation_mm_day);
      console.log('Response also includes:');
      console.log('- Rainfall today:', data.rainfall_mm_today, 'mm');
      console.log('- Rainfall forecast (3 days):', data.rainfall_forecast_next_3days_mm, 'mm');
      console.log('- Soil moisture change:', data.soil_moisture_change_percent, '%');
      console.log('═══════════════════════════════════════');
      
    } catch (error) {
      console.error('═══════════════════════════════════════');
      console.error('❌ STEP X: ERROR CAUGHT!');
      console.error('Error type:', error instanceof TypeError ? 'Network/Connection Error' : 'Other Error');
      console.error('Error message:', (error as Error).message);
      console.error('Full error:', error);
      console.error('');
      console.error('🔧 TROUBLESHOOTING:');
      console.error('1. Check network connection');
      console.error('2. Verify API is accessible: https://irrigation.khray.tech/predict');
      console.error('3. Check if location coordinates are valid');
      console.error('');
      console.error('⚠️ Using fallback demo data (3.69)');
      console.error('═══════════════════════════════════════');
      
      // Fallback to demo data if API is unavailable
      setPrediction({
        prediction: 3.69,
        farm_area: farmAreaGuntha,
        soil_type: soilType,
        crop_type: cropType,
        weather_condition: 'sunny',
      });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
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
          <View style={styles.headerActions}>
            <Narrator text={narratorText} language={language} size="small" label={false} />
            <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
          </View>
        </View>
        <Text style={styles.headerTitle}>
          {t('Irrigation Management', 'सिंचाई प्रबंधन', 'ನೀರಾವರಿ ನಿರ್ವಹಣೆ')}
        </Text>
        <Text style={styles.headerSubtitle}>
          {t('AI-powered water optimization', 'एआई-संचालित जल अनुकूलन', 'AI-ಚಾಲಿತ ನೀರಿನ ಅನುಕೂಲನ')}
        </Text>
        <View style={styles.headerBadge}>
          <FontAwesome name="bolt" size={12} color="#FFD700" />
          <Text style={styles.headerBadgeText}>{t('Live Sensors', 'लाइव सेंसर', 'ಲೈವ್ ಸೆನ್ಸರ್')}</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* Pump Running Time Card - Farmer Friendly */}
        {prediction && (() => {
          // Calculate pump running time
          // 1 guntha = 101.17 sq meters
          // Water needed (liters) = mm × gunthas × 101.17
          // 1 HP pump ≈ 2500 liters/hour
          const waterLiters = prediction.prediction * farmAreaGuntha * 101.17;
          const pumpLitersPerHour = pumpHP * 2500;
          const pumpHours = waterLiters / pumpLitersPerHour;
          const hours = Math.floor(pumpHours);
          const minutes = Math.round((pumpHours - hours) * 60);
          
          return (
            <View style={[styles.pumpTimeCard, { backgroundColor: isDark ? colors.card : '#E8F5E9', borderColor: colors.primary }]}>
              <View style={styles.pumpTimeHeader}>
                <FontAwesome name="clock-o" size={32} color={colors.primary} />
                <Text style={[styles.pumpTimeTitle, { color: colors.primary }]}>
                  {t('Pump Running Time', 'पंप चलाने का समय', 'ಪಂಪ್ ಚಾಲಾನೆ ಸಮಯ')}
                </Text>
              </View>
              <View style={styles.pumpTimeMain}>
                <Text style={[styles.pumpTimeValue, { color: colors.text }]}>
                  {hours > 0 ? `${hours}` : ''}
                  {hours > 0 && <Text style={[styles.pumpTimeUnit, { color: colors.textSecondary }]}> {t('hr', 'घंटे', 'ಗಂಟೆ')} </Text>}
                  {minutes}
                  <Text style={[styles.pumpTimeUnit, { color: colors.textSecondary }]}> {t('min', 'मिनट', 'ನಿಮಿಷ')}</Text>
                </Text>
              </View>
              <View style={styles.pumpTimeDetails}>
                <Text style={[styles.pumpTimeDetailText, { color: colors.textSecondary }]}>
                  🌾 {farmAreaGuntha} {t('Guntha', 'गुंठा', 'ಗುಂಟ')} • ⚡ {pumpHP} HP
                </Text>
                <Text style={[styles.pumpTimeDetailText, { color: colors.textSecondary }]}>
                  💧 {Math.round(waterLiters).toLocaleString()} {t('liters', 'लीटर', 'ಲೀಟರ್')}
                </Text>
              </View>
            </View>
          );
        })()}

        {/* AI Recommendation Card (Secondary) */}
        {prediction && (
          <View style={[styles.predictionCard, { backgroundColor: colors.card }]}>
            <View style={styles.predictionHeader}>
              <FontAwesome name="lightbulb-o" size={28} color="#FFD700" />
              <Text style={[styles.predictionTitle, { color: colors.text }]}>
                {t('AI Recommendation', 'एआई सिफारिश', 'AI ಶಿಫಾರಸು')}
              </Text>
            </View>
            <View style={styles.predictionContent}>
              <Text style={[styles.predictionLabel, { color: colors.textSecondary }]}>
                {t('Recommended Irrigation', 'अनुशंसित सिंचाई', 'ಶಿಫಾರಸು ಮಾಡಿದ ನೀರಾವರಿ')}
              </Text>
              <Text style={[styles.predictionValue, { color: colors.primary }]}>
                {prediction.prediction.toFixed(2)} mm/day
              </Text>
              {prediction.farm_area && (
                <View style={styles.predictionDetails}>
                  <Text style={[styles.predictionDetailText, { color: colors.textSecondary }]}>
                    🌾 {prediction.crop_type} • {prediction.farm_area} {t('Guntha', 'गुंठा', 'ಗುಂಟ')} • {prediction.soil_type}
                  </Text>
                  <Text style={[styles.predictionDetailText, { color: colors.textSecondary }]}>
                    {prediction.weather_condition === 'rainy' ? '🌧️' : prediction.weather_condition === 'cloudy' ? '⛅' : '☀️'} {prediction.weather_condition}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.predictionFooter}>
              <FontAwesome name="info-circle" size={14} color={colors.textMuted} />
              <Text style={[styles.predictionFooterText, { color: colors.textMuted }]}>
                {t('Calculated by AI model', 'एआई मॉडल द्वारा गणना की गई', 'AI ಮಾದರಿಯಿಂದ ಲೆಕ್ಕಿಸಲಾಗಿದೆ')}
              </Text>
            </View>
          </View>
        )}

        {/* Input Data Grid - 2 Columns */}
        <View style={styles.dataGrid}>
          {/* Location Data */}
          <View style={[styles.dataCard, { backgroundColor: colors.card }]}>
            <View style={styles.dataCardHeader}>
              <FontAwesome name="map-marker" size={20} color={colors.primary} />
              <Text style={[styles.dataCardTitle, { color: colors.text }]}>
                {t('Location', 'स्थान', 'ಸ್ಥಳ')}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                {t('Latitude', 'अक्षांश', 'ಅಕ್ಷಾಂಶ')}
              </Text>
              <Text style={[styles.dataValue, { color: colors.text }]}>{location.latitude.toFixed(4)}°</Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                {t('Longitude', 'देशांतर', 'ರೇಖಾಂಶ')}
              </Text>
              <Text style={[styles.dataValue, { color: colors.text }]}>{location.longitude.toFixed(4)}°</Text>
            </View>
          </View>

          {/* Soil Moisture */}
          <View style={[styles.dataCard, { backgroundColor: colors.card }]}>
            <View style={styles.dataCardHeader}>
              <FontAwesome name="tint" size={20} color="#0066cc" />
              <Text style={[styles.dataCardTitle, { color: colors.text }]}>
                {t('Soil Moisture', 'मिट्टी की नमी', 'ಮಣ್ಣಿನ ತಇಶನ')}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                {t('Current', 'वर्तमान', 'ಪ್ರಸ್ತುತ')}
              </Text>
              <Text style={[styles.dataValue, { color: colors.text }]}>{sensors.soil_moisture_percent}%</Text>
            </View>
            <View style={[styles.dataBadge, { backgroundColor: colors.background }]}>
              <Text style={[styles.dataBadgeText, { color: colors.textSecondary }]}>
                {t('🔬 Sensor', '🔬 सेंसर', '🔬 ಸೆನ್ಸರ್')}
              </Text>
            </View>
          </View>

          {/* Soil Temperature */}
          <View style={[styles.dataCard, { backgroundColor: colors.card }]}>
            <View style={styles.dataCardHeader}>
              <FontAwesome name="thermometer-half" size={20} color="#ff6347" />
              <Text style={[styles.dataCardTitle, { color: colors.text }]}>
                {t('Soil Temp', 'मिट्टी का तापमान', 'ಮಣ್ಣಿನ ತापमान')}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                {t('Current', 'वर्तमान', 'ಪ್ರಸ್ತುತ')}
              </Text>
              <Text style={[styles.dataValue, { color: colors.text }]}>{sensors.temperature}°C</Text>
            </View>
            <View style={[styles.dataBadge, { backgroundColor: colors.background }]}>
              <Text style={[styles.dataBadgeText, { color: colors.textSecondary }]}>
                {t('🔬 Sensor', '🔬 सेंसर', '🔬 ಸೆನ್ಸರ್')}
              </Text>
            </View>
          </View>

          {/* Weather Temperature */}
          <View style={[styles.dataCard, { backgroundColor: colors.card }]}>
            <View style={styles.dataCardHeader}>
              <FontAwesome name="sun-o" size={20} color="#FFA500" />
              <Text style={[styles.dataCardTitle, { color: colors.text }]}>
                {t('Air Temp', 'हवा का तापमान', 'ಗಾಳಿಯ ತಾपमान')}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                {t('Current', 'वर्तमान', 'ಪ್ರಸ್ತುತ')}
              </Text>
              <Text style={[styles.dataValue, { color: colors.text }]}>{weather?.temperature.toFixed(1)}°C</Text>
            </View>
            <View style={[styles.dataBadge, { backgroundColor: colors.background }]}>
              <Text style={[styles.dataBadgeText, { color: colors.textSecondary }]}>
                {t('🌦 Weather API', '🌦 मौसम API', '🌦 ಹವಾಮಾನ API')}
              </Text>
            </View>
          </View>

          {/* Current Rainfall */}
          <View style={[styles.dataCard, { backgroundColor: colors.card }]}>
            <View style={styles.dataCardHeader}>
              <FontAwesome name="cloud" size={20} color="#4682B4" />
              <Text style={[styles.dataCardTitle, { color: colors.text }]}>
                {t('Current Rainfall', 'वर्तमान वर्षा', 'ಪ್ರಸ್ತುತ ಮಳೆ')}
              </Text>
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>
                {t('Today', 'आज', 'ಇಂದು')}
              </Text>
              <Text style={[styles.dataValue, { color: colors.text }]}>{weather?.rainfall_mm.toFixed(1)} mm</Text>
            </View>
            <View style={[styles.dataBadge, { backgroundColor: colors.background }]}>
              <Text style={[styles.dataBadgeText, { color: colors.textSecondary }]}>
                {t('🌦 Weather API', '🌦 मौसम API', '🌦 ಹವಾಮಾನ API')}
              </Text>
            </View>
          </View>

          {/* Rainfall Forecast - Full Width */}
          <View style={[styles.dataCard, styles.fullWidthCard, { backgroundColor: colors.card }]}>
            <View style={styles.dataCardHeader}>
              <FontAwesome name="calendar" size={20} color="#32CD32" />
              <Text style={[styles.dataCardTitle, { color: colors.text }]}>
                {t('Rainfall Forecast (3 Days)', 'वर्षा पूर्वानुमान (3 दिन)', 'ಮಳೆ ಮುನ್ಸೂಚನೆ (3 ದಿನ)')}
              </Text>
            </View>
            <View style={styles.forecastContainer}>
              {weather?.rainfall_forecast.map((rain, index) => (
                <View key={index} style={styles.forecastItem}>
                  <Text style={[styles.forecastDay, { color: colors.textSecondary }]}>
                    {t(`Day ${index + 1}`, `दिन ${index + 1}`, `ದिन ${index + 1}`)}
                  </Text>
                  <FontAwesome 
                    name={rain > 5 ? "tint" : rain > 0 ? "cloud" : "sun-o"} 
                    size={24} 
                    color={rain > 5 ? "#4682B4" : rain > 0 ? "#87CEEB" : "#FFA500"} 
                  />
                  <Text style={[styles.forecastValue, { color: colors.text }]}>{rain.toFixed(1)} mm</Text>
                </View>
              ))}
            </View>
            <View style={[styles.dataBadge, { backgroundColor: colors.background }]}>
              <Text style={[styles.dataBadgeText, { color: colors.textSecondary }]}>
                {t('🌦 Weather API', '🌦 मौसम API', '🌦 ಹವಾಮಾನ API')}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 15,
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
  langToggle: {
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 5,
  },
  langToggleText: {
    color: '#006400',
    fontSize: 14,
    fontWeight: 'bold',
  },
  content: {
    padding: 15,
  },
  // Pump Time Card - Main farmer-friendly display
  pumpTimeCard: {
    backgroundColor: '#E8F5E9',
    borderRadius: 20,
    padding: 25,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 3,
    borderColor: '#006400',
    alignItems: 'center',
  },
  pumpTimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 12,
  },
  pumpTimeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#006400',
  },
  pumpTimeMain: {
    paddingVertical: 10,
  },
  pumpTimeValue: {
    fontSize: 52,
    fontWeight: 'bold',
    color: '#006400',
  },
  pumpTimeUnit: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2E7D32',
  },
  pumpTimeDetails: {
    marginTop: 15,
    alignItems: 'center',
    gap: 5,
  },
  pumpTimeDetailText: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },
  // AI Prediction Card
  predictionCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    borderLeftWidth: 6,
    borderLeftColor: '#006400',
  },
  predictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  predictionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#006400',
  },
  predictionContent: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  predictionLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  predictionValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#006400',
    marginBottom: 10,
  },
  predictionDetails: {
    marginTop: 10,
    alignItems: 'center',
    gap: 5,
  },
  predictionDetailText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  predictionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  predictionFooterText: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
  // Data Grid
  dataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },
  dataCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 18,
    width: '47.5%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  fullWidthCard: {
    width: '100%',
  },
  dataCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 8,
  },
  dataCardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  dataItem: {
    marginBottom: 8,
  },
  dataLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  dataValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#006400',
  },
  dataBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  dataBadgeText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
  },
  // Forecast
  forecastContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
  },
  forecastItem: {
    alignItems: 'center',
    gap: 8,
  },
  forecastDay: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  forecastValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#006400',
  },
});

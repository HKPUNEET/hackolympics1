import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, ScrollView, View, Text, TouchableOpacity, ActivityIndicator, RefreshControl, useColorScheme, Alert, TextInput, Modal } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import LanguageToggle from '../components/LanguageToggle';
import Narrator from '../components/Narrator';
import { theme as AppTheme } from '../constants/Colors';

// API Configuration
const API_BASE_URL = 'https://fertilizer.khray.tech';

interface SoilData {
  n: number;
  p: number;
  k: number;
  ph: number;
}

interface FertilizerRecommendation {
  crop_input: string;
  crop_normalized: string;
  predicted_yield_kg_per_ha: number;
  yield_range_kg_per_ha: {
    min: number;
    max: number;
    typical: number;
  };
  required_NPK_kg_per_ha: {
    N: number;
    P: number;
    K: number;
  };
  additional_NPK_needed_kg_per_ha: {
    N: number;
    P: number;
    K: number;
  };
  fertilizers_needed_kg_per_ha: {
    Urea?: number;
    DAP?: number;
    MOP?: number;
  };
  nutrients_from_fertilizers_kg_per_ha: {
    Urea?: { N: number; P: number; K: number };
    DAP?: { N: number; P: number; K: number };
    MOP?: { N: number; P: number; K: number };
  };
  daily_fertilizer_schedule_kg_per_ha: {
    Urea?: number;
    DAP?: number;
    MOP?: number;
  };
  staged_fertilizer_schedule_kg_per_ha: {
    Basal: {
      Urea?: number;
      DAP?: number;
      MOP?: number;
    };
    Tillering: {
      Urea?: number;
      DAP?: number;
      MOP?: number;
    };
    Flowering: {
      Urea?: number;
      DAP?: number;
      MOP?: number;
    };
  };
  crop_cycle_days: number;
  nutrient_factor: number;
}

interface CropOption {
  id: string;
  name: { en: string; hi: string; kn: string };
}

// Common crops in India
const CROP_OPTIONS: CropOption[] = [
  { id: 'rice', name: { en: 'Rice', hi: 'धान', kn: 'ಅಕ್ಕಿ' } },
  { id: 'wheat', name: { en: 'Wheat', hi: 'गेहूं', kn: 'ಗೋಧಿ' } },
  { id: 'maize', name: { en: 'Maize', hi: 'मक्का', kn: 'ಜೋಳ' } },
  { id: 'sugarcane', name: { en: 'Sugarcane', hi: 'गन्ना', kn: 'ಕಬ್ಬು' } },
  { id: 'cotton', name: { en: 'Cotton', hi: 'कपास', kn: 'ಹತ್ತಿ' } },
  { id: 'tomato', name: { en: 'Tomato', hi: 'टमाटर', kn: 'ಟೊಮೆಟೊ' } },
  { id: 'potato', name: { en: 'Potato', hi: 'आलू', kn: 'ಆಲೂಗೆಡ್ಡೆ' } },
  { id: 'onion', name: { en: 'Onion', hi: 'प्याज', kn: 'ಈರುಳ್ಳಿ' } },
  { id: 'soybean', name: { en: 'Soybean', hi: 'सोयाबीन', kn: 'ಸೋಯಾಬೀನ್' } },
  { id: 'groundnut', name: { en: 'Groundnut', hi: 'मूंगफली', kn: 'ಕಡಲೆಕಾಯಿ' } },
];

export default function FertiliserScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? AppTheme.dark : AppTheme.light;
  
  const [language, setLanguage] = useState<'en' | 'hi' | 'kn'>('en');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [recommendation, setRecommendation] = useState<FertilizerRecommendation | null>(null);
  const [soilData, setSoilData] = useState<SoilData | null>(null);
  
  // Additional inputs
  const [selectedCrop, setSelectedCrop] = useState<string>('rice');
  const [temperature, setTemperature] = useState<string>('25');
  const [humidity, setHumidity] = useState<string>('60');
  const [rainfall, setRainfall] = useState<string>('200');
  const [showCropModal, setShowCropModal] = useState(false);
  const [hasData, setHasData] = useState(false);
  
  const router = useRouter();

  const getText = (en: string, hi: string, kn: string) => {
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
  const narratorText = getText(
    'Fertiliser Recommendation. AI-powered fertiliser schedule for your crops. Shows Urea, DAP, MOP and Zinc Sulfate requirements with estimated cost.',
    'उर्वरक सिफारिश। आपकी फसलों के लिए एआई द्वारा उर्वरक अनुसूची। यूरिया, डीएपी, एमओपी और जिंक सल्फेट की आवश्यकता।',
    'ಗೊಬ್ಬರ ಶಿಫಾರಸು. ನಿಮ್ಮ ಬೆಳೆಗಳಿಗೆ AI ಆಧಾರಿತ ಗೊಬ್ಬರ ವೇಳಾಪಟ್ಟಿ. ಯೂರಿಯಾ, DAP, MOP ಮತ್ತು ಸತು ಸಲ್ಫೇಟ್ ಅವಶ್ಯಕತೆಗಳು.'
  );

  // Reload soil data every time screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadSoilData();
    }, [])
  );

  const loadSoilData = async () => {
    try {
      const stored = await AsyncStorage.getItem('soilData');
      if (stored) {
        const data = JSON.parse(stored);
        setSoilData(data);
        setHasData(true);
        console.log('Loaded soil data from OCR:', data);
      } else {
        // Default values if no soil data
        setSoilData({ n: 305, p: 36, k: 69, ph: 6.39 });
        setHasData(false);
      }
    } catch (error) {
      console.error('Error loading soil data:', error);
      setSoilData({ n: 305, p: 36, k: 69, ph: 6.39 });
    }
  };

  const callFertilizerAPI = async () => {
    if (!soilData) {
      Alert.alert(
        getText('No Soil Data', 'मिट्टी का डेटा नहीं', 'ಮಣ್ಣಿನ ಡೇಟಾ ಇಲ್ಲ'),
        getText(
          'Please scan soil report first from Camera tab',
          'कृपया पहले कैमरा टैब से मिट्टी रिपोर्ट स्कैन करें',
          'ದಯವಿಟ್ಟು ಮೊದಲು ಕ್ಯಾಮರಾ ಟ್ಯಾಬ್‌ನಿಂದ ಮಣ್ಣಿನ ವರದಿಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'
        )
      );
      return;
    }

    setLoading(true);

    try {
      // Prepare request payload
      const payload = {
        crop: selectedCrop,
        district: "Bangalore", // TODO: Get from user location
        soil_N: soilData.n,
        soil_P: soilData.p,
        soil_K: soilData.k,
      };

      console.log('Calling API with payload:', payload);

      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('API Response:', data);

      // API returns data directly in the expected format
      setRecommendation(data as FertilizerRecommendation);
      
      // Save recommendation
      await AsyncStorage.setItem('lastFertilizerRecommendation', JSON.stringify(data));

      Alert.alert(
        getText('Success!', 'सफलता!', 'ಯಶಸ್ವಿ!'),
        getText(
          'Fertilizer recommendation generated',
          'उर्वरक सिफारिश तैयार हो गई',
          'ಗೊಬ್ಬರ ಶಿಫಾರಸು ರಚಿಸಲಾಗಿದೆ'
        )
      );

    } catch (error) {
      console.error('API Error:', error);
      
      Alert.alert(
        getText('API Error', 'एपीआई त्रुटि', 'API ದೋಷ'),
        getText(
          `Failed to get recommendation: ${error instanceof Error ? error.message : 'Unknown error'}`,
          `सिफारिश प्राप्त करने में विफल: ${error instanceof Error ? error.message : 'अज्ञात त्रुटि'}`,
          `ಶಿಫಾರಸು ಪಡೆಯಲು ವಿಫಲವಾಗಿದೆ: ${error instanceof Error ? error.message : 'ಅಜ್ಞಾತ ದೋಷ'}`
        )
      );

      // Load cached recommendation if available
      await loadCachedRecommendation();
    } finally {
      setLoading(false);
    }
  };

  const loadCachedRecommendation = async () => {
    try {
      const cached = await AsyncStorage.getItem('lastFertilizerRecommendation');
      if (cached) {
        setRecommendation(JSON.parse(cached));
      }
    } catch (error) {
      console.error('Error loading cached recommendation:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await callFertilizerAPI();
    setRefreshing(false);
  };

  const getCropName = (cropId: string) => {
    const crop = CROP_OPTIONS.find(c => c.id === cropId);
    if (!crop) return cropId;
    return crop.name[language];
  };

  const calculateCost = () => {
    if (!recommendation) return 0;
    
    // Prices per kg (approximate market rates in ₹)
    const ureaPrice = 6; // ₹6 per kg
    const dapPrice = 28; // ₹28 per kg
    const mopPrice = 18; // ₹18 per kg

    const fert = recommendation.fertilizers_needed_kg_per_ha;
    const totalCost = 
      ((fert.Urea || 0) * ureaPrice) +
      ((fert.DAP || 0) * dapPrice) +
      ((fert.MOP || 0) * mopPrice);

    return totalCost;
  };

  // Check if any fertilizer is needed
  const hasFertilizerNeeded = () => {
    if (!recommendation) return false;
    const fert = recommendation.fertilizers_needed_kg_per_ha;
    return (fert.Urea || 0) > 0 || (fert.DAP || 0) > 0 || (fert.MOP || 0) > 0;
  };

  if (loading && !recommendation) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          {getText('Getting recommendations...', 'सिफारिशें प्राप्त की जा रही हैं...', 'ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...')}
        </Text>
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
            <Narrator text={narratorText} language={language} size="small" label={false} darkMode={isDark} />
            <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
          </View>
        </View>
        <Text style={styles.headerTitle}>
          {getText('Fertiliser Recommendation', 'उर्वरक सिफारिश', 'ಗೊಬ್ಬರ ಶಿಫಾರಸು')}
        </Text>
        <Text style={styles.headerSubtitle}>
          {getText('ML-powered nutrient optimization', 'एमएल-संचालित पोषक तत्व अनुकूलन', 'ML-ಚಾಲಿತ ಪೋಷಕಾಂಶ ಅನುಕೂಲನ')}
        </Text>
        <View style={styles.headerBadge}>
          <FontAwesome name="flask" size={12} color="#FFD700" />
          <Text style={styles.headerBadgeText}>{getText('OCR + ML Model', 'OCR + ML मॉडल', 'OCR + ML ಮಾಡೆಲ್')}</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* OCR Data Banner */}
        {hasData && (
          <View style={[styles.ocrBanner, { backgroundColor: colors.primary + '20', borderColor: colors.primary }]}>
            <FontAwesome name="check-circle" size={18} color={colors.primary} />
            <Text style={[styles.ocrBannerText, { color: colors.primary }]}>
              {getText('✓ Soil data loaded from OCR scan', '✓ OCR स्कैन से मिट्टी का डेटा लोड किया गया', '✓ OCR ಸ್ಕ್ಯಾನ್‌ನಿಂದ ಮಣ್ಣಿನ ಡೇಟಾ ಲೋಡ್ ಆಗಿದೆ')}
            </Text>
          </View>
        )}

        {/* Soil Data Card - Editable */}
        <View style={[styles.dataCard, { backgroundColor: colors.card }]}>
          <View style={styles.dataHeader}>
            <FontAwesome name="leaf" size={24} color={colors.primary} />
            <Text style={[styles.dataTitle, { color: colors.text }]}>
              {getText('Soil Data (from OCR)', 'मिट्टी का डेटा (OCR से)', 'ಮಣ್ಣಿನ ಡೇಟಾ (OCR ನಿಂದ)')}
            </Text>
            <Text style={[styles.editHint, { color: colors.textSecondary }]}>
              {getText('(tap to edit)', '(संपादित करें)', '(ಎಡಿಟ್ ಮಾಡಿ)')}
            </Text>
          </View>
          <View style={styles.dataGrid}>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>N</Text>
              <TextInput
                style={[styles.dataInput, { color: colors.primary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
                value={soilData?.n?.toString() || '0'}
                onChangeText={(text) => setSoilData(prev => ({ ...prev!, n: parseFloat(text) || 0 }))}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>P</Text>
              <TextInput
                style={[styles.dataInput, { color: colors.primary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
                value={soilData?.p?.toString() || '0'}
                onChangeText={(text) => setSoilData(prev => ({ ...prev!, p: parseFloat(text) || 0 }))}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>K</Text>
              <TextInput
                style={[styles.dataInput, { color: colors.primary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
                value={soilData?.k?.toString() || '0'}
                onChangeText={(text) => setSoilData(prev => ({ ...prev!, k: parseFloat(text) || 0 }))}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={styles.dataItem}>
              <Text style={[styles.dataLabel, { color: colors.textSecondary }]}>pH</Text>
              <TextInput
                style={[styles.dataInput, { color: colors.primary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
                value={soilData?.ph?.toString() || '7'}
                onChangeText={(text) => setSoilData(prev => ({ ...prev!, ph: parseFloat(text) || 7 }))}
                keyboardType="numeric"
                placeholder="7"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>
        </View>

        {/* Input Parameters Card */}
        <View style={[styles.inputCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.inputCardTitle, { color: colors.text }]}>
            {getText('Crop Selection', 'फसल चयन', 'ಬೆಳೆ ಆಯ್ಕೆ')}
          </Text>

          {/* Crop Selection */}
          <TouchableOpacity 
            style={[styles.inputRow, { borderBottomWidth: 0 }]}
            onPress={() => setShowCropModal(true)}
          >
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              {getText('Crop', 'फसल', 'ಬೆಳೆ')}
            </Text>
            <View style={styles.inputValueContainer}>
              <Text style={[styles.inputValue, { color: colors.text }]}>{getCropName(selectedCrop)}</Text>
              <FontAwesome name="chevron-right" size={14} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Generate Button */}
        <TouchableOpacity 
          style={[styles.generateButton, { backgroundColor: colors.primary }]}
          onPress={callFertilizerAPI}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <FontAwesome name="cogs" size={18} color="white" />
              <Text style={styles.generateButtonText}>
                {getText('Generate Recommendation', 'सिफारिश बनाएं', 'ಶಿಫಾರಸು ರಚಿಸಿ')}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* AI Recommendation Card */}
        {recommendation && (
          <>
            {/* Yield Prediction Card */}
            <View style={[styles.yieldCard, { backgroundColor: colors.card }]}>
              <View style={styles.yieldHeader}>
                <FontAwesome name="line-chart" size={24} color="#ff8c00" />
                <Text style={[styles.yieldTitle, { color: colors.text }]}>
                  {getText('Predicted Yield', 'अनुमानित उपज', 'ಅಂದಾಜು ಇಳುವರಿ')}
                </Text>
              </View>
              <Text style={[styles.yieldValue, { color: colors.primary }]}>
                {recommendation.predicted_yield_kg_per_ha.toFixed(0)} {getText('kg/ha', 'किलो/हेक्टेयर', 'ಕೆಜಿ/ಹೆಕ್ಟೇರ್')}
              </Text>
              <Text style={[styles.yieldSubtext, { color: colors.textSecondary }]}>
                {getText('Range', 'सीमा', 'ವ್ಯಾಪ್ತಿ')}: {recommendation.yield_range_kg_per_ha.min} - {recommendation.yield_range_kg_per_ha.max} kg/ha
              </Text>
              <Text style={[styles.yieldSubtext, { color: colors.textSecondary }]}>
                {getText('Crop Cycle', 'फसल चक्र', 'ಬೆಳೆ ಚಕ್ರ')}: {recommendation.crop_cycle_days} {getText('days', 'दिन', 'ದಿನಗಳು')} • {getText('Factor', 'कारक', 'ಅಂಶ')}: {recommendation.nutrient_factor.toFixed(2)}x
              </Text>
            </View>

            {/* Fertilizers Required Card */}
            {hasFertilizerNeeded() ? (
              <View style={[styles.fertilizerCard, { backgroundColor: colors.card }]}>
                <View style={styles.fertilizerHeader}>
                  <FontAwesome name="flask" size={28} color="#00a86b" />
                  <Text style={[styles.fertilizerTitle, { color: '#00a86b' }]}>
                    {getText('Fertilizers Required (per ha)', 'उर्वरक आवश्यक (प्रति हेक्टेयर)', 'ಗೊಬ್ಬರ ಅಗತ್ಯ (ಪ್ರತಿ ಹೆ)')}
                  </Text>
                </View>

                <View style={styles.fertilizerList}>
                  {(recommendation.fertilizers_needed_kg_per_ha.Urea || 0) > 0 && (
                    <View style={styles.fertilizerItem}>
                      <View style={styles.fertilizerDot} />
                      <Text style={[styles.fertilizerText, { color: colors.text }]}>
                        Urea – <Text style={styles.fertilizerBold}>{recommendation.fertilizers_needed_kg_per_ha.Urea?.toFixed(1)} kg</Text>
                      </Text>
                    </View>
                  )}
                  {(recommendation.fertilizers_needed_kg_per_ha.DAP || 0) > 0 && (
                    <View style={styles.fertilizerItem}>
                      <View style={styles.fertilizerDot} />
                      <Text style={[styles.fertilizerText, { color: colors.text }]}>
                        DAP – <Text style={styles.fertilizerBold}>{recommendation.fertilizers_needed_kg_per_ha.DAP?.toFixed(1)} kg</Text>
                      </Text>
                    </View>
                  )}
                  {(recommendation.fertilizers_needed_kg_per_ha.MOP || 0) > 0 && (
                    <View style={styles.fertilizerItem}>
                      <View style={styles.fertilizerDot} />
                      <Text style={[styles.fertilizerText, { color: colors.text }]}>
                        MOP – <Text style={styles.fertilizerBold}>{recommendation.fertilizers_needed_kg_per_ha.MOP?.toFixed(1)} kg</Text>
                      </Text>
                    </View>
                  )}
                </View>

                <View style={[styles.costSection, { borderTopColor: colors.border }]}>
                  <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
                    {getText('Estimated Cost', 'अनुमानित लागत', 'ಅಂದಾಜು ವೆಚ್ಚ')}
                  </Text>
                  <Text style={[styles.costValue, { color: colors.primary }]}>₹{calculateCost().toFixed(0)}/ha</Text>
                </View>
              </View>
            ) : (
              <View style={[styles.noFertilizerCard, { backgroundColor: colors.card }]}>
                <FontAwesome name="check-circle" size={48} color="#00a86b" />
                <Text style={[styles.noFertilizerTitle, { color: colors.text }]}>
                  {getText('No Fertilizer Needed!', 'कोई उर्वरक की जरूरत नहीं!', 'ಯಾವುದೇ ಗೊಬ್ಬರ ಅಗತ್ಯವಿಲ್ಲ!')}
                </Text>
                <Text style={[styles.noFertilizerText, { color: colors.textSecondary }]}>
                  {getText('Your soil already has sufficient nutrients for this crop.', 'आपकी मिट्टी में पहले से ही इस फसल के लिए पर्याप्त पोषक तत्व हैं।', 'ನಿಮ್ಮ ಮಣ್ಣಿನಲ್ಲಿ ಈ ಬೆಳೆಗೆ ಈಗಾಗಲೇ ಸಾಕಷ್ಟು ಪೋಷಕಾಂಶಗಳಿವೆ.')}
                </Text>
              </View>
            )}

            {/* Daily Schedule Card - only show if fertilizer needed */}
            {hasFertilizerNeeded() && (
              <View style={[styles.scheduleCard, { backgroundColor: colors.card }]}>
                <View style={styles.scheduleHeader}>
                  <FontAwesome name="calendar" size={20} color="#2196f3" />
                  <Text style={[styles.scheduleTitle, { color: colors.text }]}>
                    {getText('Daily Application (per ha)', 'दैनिक उपयोग (प्रति हेक्टेयर)', 'ದೈನಂದಿನ ಅನ್ವಯ (ಪ್ರತಿ ಹೆ)')}
                  </Text>
                </View>
                {(recommendation.daily_fertilizer_schedule_kg_per_ha.Urea || 0) > 0 && (
                  <View style={styles.scheduleRow}>
                    <Text style={[styles.scheduleLabel, { color: colors.textSecondary }]}>Urea:</Text>
                    <Text style={[styles.scheduleValue, { color: colors.text }]}>{recommendation.daily_fertilizer_schedule_kg_per_ha.Urea?.toFixed(2)} kg/day</Text>
                  </View>
                )}
                {(recommendation.daily_fertilizer_schedule_kg_per_ha.DAP || 0) > 0 && (
                  <View style={styles.scheduleRow}>
                    <Text style={[styles.scheduleLabel, { color: colors.textSecondary }]}>DAP:</Text>
                    <Text style={[styles.scheduleValue, { color: colors.text }]}>{recommendation.daily_fertilizer_schedule_kg_per_ha.DAP?.toFixed(2)} kg/day</Text>
                  </View>
                )}
                {(recommendation.daily_fertilizer_schedule_kg_per_ha.MOP || 0) > 0 && (
                  <View style={styles.scheduleRow}>
                    <Text style={[styles.scheduleLabel, { color: colors.textSecondary }]}>MOP:</Text>
                    <Text style={[styles.scheduleValue, { color: colors.text }]}>{recommendation.daily_fertilizer_schedule_kg_per_ha.MOP?.toFixed(2)} kg/day</Text>
                  </View>
                )}
              </View>
            )}

            {/* Staged Schedule Card - only show if fertilizer needed */}
            {hasFertilizerNeeded() && (
              <View style={[styles.stagedCard, { backgroundColor: colors.card }]}>
                <View style={styles.stagedHeader}>
                  <FontAwesome name="list-ol" size={20} color="#9c27b0" />
                  <Text style={[styles.stagedTitle, { color: colors.text }]}>
                    {getText('Growth Stage Schedule', 'वृद्धि चरण अनुसूची', 'ಬೆಳವಣಿಗೆ ಹಂತದ ವೇಳಾಪಟ್ಟಿ')}
                  </Text>
                </View>

                {/* Basal Stage */}
                <View style={styles.stageSection}>
                  <Text style={[styles.stageTitle, { color: colors.primary }]}>
                    🌱 {getText('Basal (Base)', 'बेसल (आधार)', 'ಬೇಸಲ್ (ಮೂಲ)')}
                  </Text>
                  <Text style={[styles.stageText, { color: colors.text }]}>
                    Urea: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Basal.Urea || 0).toFixed(1)} | DAP: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Basal.DAP || 0).toFixed(1)} | MOP: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Basal.MOP || 0).toFixed(1)} kg
                  </Text>
                </View>

                {/* Tillering Stage */}
                <View style={styles.stageSection}>
                  <Text style={[styles.stageTitle, { color: colors.primary }]}>
                    🌿 {getText('Tillering (Growth)', 'टिलरिंग (वृद्धि)', 'ಟಿಲ್ಲರಿಂಗ್ (ಬೆಳವಣಿಗೆ)')}
                  </Text>
                  <Text style={[styles.stageText, { color: colors.text }]}>
                    Urea: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Tillering.Urea || 0).toFixed(1)} | DAP: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Tillering.DAP || 0).toFixed(1)} | MOP: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Tillering.MOP || 0).toFixed(1)} kg
                  </Text>
                </View>

                {/* Flowering Stage */}
                <View style={styles.stageSection}>
                  <Text style={[styles.stageTitle, { color: colors.primary }]}>
                    🌾 {getText('Flowering (Reproductive)', 'फूल आना (प्रजनन)', 'ಹೂಬಿಡುವುದು (ಸಂತಾನೋತ್ಪತ್ತಿ)')}
                  </Text>
                  <Text style={[styles.stageText, { color: colors.text }]}>
                    Urea: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Flowering.Urea || 0).toFixed(1)} | DAP: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Flowering.DAP || 0).toFixed(1)} | MOP: {(recommendation.staged_fertilizer_schedule_kg_per_ha.Flowering.MOP || 0).toFixed(1)} kg
                  </Text>
                </View>
              </View>
            )}

            {/* NPK Requirements Card */}
            <View style={[styles.npkCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.npkTitle, { color: colors.text }]}>
                {getText('Additional NPK Needed (per ha)', 'अतिरिक्त एनपीके आवश्यकता', 'ಹೆಚ್ಚುವರಿ NPK ಅಗತ್ಯ')}
              </Text>
              <View style={styles.npkRow}>
                <View style={styles.npkItem}>
                  <Text style={[styles.npkLabel, { color: colors.textSecondary }]}>N</Text>
                  <Text style={[styles.npkValue, { color: colors.text }]}>{recommendation.additional_NPK_needed_kg_per_ha.N.toFixed(1)}</Text>
                  <Text style={[styles.npkUnit, { color: colors.textMuted }]}>kg</Text>
                </View>
                <View style={styles.npkItem}>
                  <Text style={[styles.npkLabel, { color: colors.textSecondary }]}>P</Text>
                  <Text style={[styles.npkValue, { color: colors.text }]}>{recommendation.additional_NPK_needed_kg_per_ha.P.toFixed(1)}</Text>
                  <Text style={[styles.npkUnit, { color: colors.textMuted }]}>kg</Text>
                </View>
                <View style={styles.npkItem}>
                  <Text style={[styles.npkLabel, { color: colors.textSecondary }]}>K</Text>
                  <Text style={[styles.npkValue, { color: colors.text }]}>{recommendation.additional_NPK_needed_kg_per_ha.K.toFixed(1)}</Text>
                  <Text style={[styles.npkUnit, { color: colors.textMuted }]}>kg</Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* Buy Button */}
        {recommendation && hasFertilizerNeeded() && (
          <TouchableOpacity 
            style={[styles.buyButton, { backgroundColor: '#ff8c00' }]}
            onPress={() => router.push('/buy-fertiliser')}
          >
            <FontAwesome name="shopping-cart" size={18} color="white" />
            <Text style={styles.buyButtonText}>
              {getText('Buy Fertilizers Now', 'उर्वरक अभी खरीदें', 'ಈಗ ಗೊಬ್ಬರಗಳನ್ನು ಖರೀದಿಸಿ')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Crop Selection Modal */}
      <Modal
        visible={showCropModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCropModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {getText('Select Crop', 'फसल चुनें', 'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ')}
              </Text>
              <TouchableOpacity onPress={() => setShowCropModal(false)}>
                <FontAwesome name="times" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.cropList}>
              {CROP_OPTIONS.map((crop) => (
                <TouchableOpacity
                  key={crop.id}
                  style={[
                    styles.cropItem,
                    { borderBottomColor: colors.border },
                    selectedCrop === crop.id && { backgroundColor: isDark ? 'rgba(0, 100, 0, 0.2)' : 'rgba(0, 100, 0, 0.1)' }
                  ]}
                  onPress={() => {
                    setSelectedCrop(crop.id);
                    setShowCropModal(false);
                  }}
                >
                  <Text style={[styles.cropItemText, { color: colors.text }]}>
                    {crop.name[language]}
                  </Text>
                  {selectedCrop === crop.id && (
                    <FontAwesome name="check" size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '500',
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
  ocrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 15,
    gap: 10,
  },
  ocrBannerText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dataCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  dataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  dataGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  dataItem: {
    alignItems: 'center',
  },
  dataLabel: {
    fontSize: 14,
    marginBottom: 5,
  },
  dataValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  dataInput: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    minWidth: 60,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  editHint: {
    fontSize: 12,
    marginLeft: 'auto',
    fontStyle: 'italic',
  },
  inputCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inputCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  inputValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  textInput: {
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 8,
    minWidth: 80,
    textAlign: 'center',
  },
  generateButton: {
    paddingVertical: 16,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  generateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Yield Card Styles
  yieldCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  yieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  yieldTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  yieldValue: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  yieldSubtext: {
    fontSize: 14,
  },

  // No Fertilizer Card Styles
  noFertilizerCard: {
    borderRadius: 20,
    padding: 30,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  noFertilizerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 10,
  },
  noFertilizerText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Fertilizer Card Styles
  fertilizerCard: {
    borderRadius: 20,
    padding: 25,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    borderLeftWidth: 6,
    borderLeftColor: '#00a86b',
  },
  fertilizerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  fertilizerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#00a86b',
  },
  fertilizerList: {
    marginBottom: 20,
  },
  fertilizerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  fertilizerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00a86b',
  },
  fertilizerText: {
    fontSize: 17,
    color: '#333',
  },
  fertilizerBold: {
    fontWeight: 'bold',
    color: '#006400',
    fontSize: 18,
  },
  costSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    marginTop: 10,
  },
  costLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  costValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },

  // Schedule Card Styles
  scheduleCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },
  scheduleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  scheduleLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  scheduleValue: {
    fontSize: 15,
    fontWeight: 'bold',
  },

  // Staged Schedule Styles
  stagedCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stagedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },
  stagedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  stageSection: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  stageTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  stageText: {
    fontSize: 14,
    lineHeight: 20,
  },

  // NPK Card Styles
  npkCard: {
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  npkTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  npkRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  npkItem: {
    alignItems: 'center',
  },
  npkLabel: {
    fontSize: 14,
    marginBottom: 5,
  },
  npkValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  npkUnit: {
    fontSize: 12,
    marginTop: 2,
  },
  buyButton: {
    backgroundColor: '#ff8c00',
    paddingVertical: 16,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  buyButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  cropList: {
    padding: 10,
  },
  cropItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  cropItemText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

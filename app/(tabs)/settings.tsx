import React, { useState, useEffect } from 'react';
import { StyleSheet, ScrollView, KeyboardAvoidingView, View, Text, TouchableOpacity, TextInput, Alert, Platform, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import LanguageToggle, { Language, cycleLanguage, getText } from '@/components/LanguageToggle';
import Narrator from '@/components/Narrator';
import { theme } from '@/constants/Colors';

// Same location data from onboarding
const INDIAN_LOCATIONS = {
    'Andhra Pradesh': [
        { name: 'Visakhapatnam', lat: 17.6869, lon: 83.2185 },
        { name: 'Vijayawada', lat: 16.5062, lon: 80.6480 },
        { name: 'Guntur', lat: 16.3067, lon: 80.4365 },
        { name: 'Nellore', lat: 14.4426, lon: 79.9865 },
        { name: 'Tirupati', lat: 13.6288, lon: 79.4192 },
    ],
    'Karnataka': [
        { name: 'Bangalore', lat: 12.9716, lon: 77.5946 },
        { name: 'Mysore', lat: 12.2958, lon: 76.6394 },
        { name: 'Mangalore', lat: 12.9141, lon: 74.8560 },
        { name: 'Hubli', lat: 15.3647, lon: 75.1240 },
        { name: 'Belgaum', lat: 15.8497, lon: 74.4977 },
        { name: 'Dharwad', lat: 15.4589, lon: 75.0078 },
        { name: 'Tumkur', lat: 13.3392, lon: 77.1006 },
        { name: 'Bellary', lat: 15.1394, lon: 76.9214 },
        { name: 'Bijapur', lat: 16.8302, lon: 75.7100 },
        { name: 'Gulbarga', lat: 17.3297, lon: 76.8343 },
        { name: 'Shimoga', lat: 13.9299, lon: 75.5681 },
        { name: 'Davangere', lat: 14.4644, lon: 75.9218 },
        { name: 'Raichur', lat: 16.2120, lon: 77.3439 },
        { name: 'Hassan', lat: 13.0072, lon: 76.0962 },
        { name: 'Udupi', lat: 13.3409, lon: 74.7421 },
        { name: 'Chitradurga', lat: 14.2226, lon: 76.3984 },
        { name: 'Kolar', lat: 13.1367, lon: 78.1294 },
        { name: 'Mandya', lat: 12.5244, lon: 76.8958 },
        { name: 'Chikmagalur', lat: 13.3161, lon: 75.7720 },
        { name: 'Bidar', lat: 17.9130, lon: 77.5199 },
        { name: 'Gadag', lat: 15.4292, lon: 75.6197 },
        { name: 'Bagalkot', lat: 16.1850, lon: 75.6972 },
        { name: 'Haveri', lat: 14.7951, lon: 75.3991 },
        { name: 'Karwar', lat: 14.8134, lon: 74.1292 },
        { name: 'Yadgir', lat: 16.7700, lon: 77.1380 },
        { name: 'Koppal', lat: 15.3510, lon: 76.1543 },
        { name: 'Chamarajanagar', lat: 11.9263, lon: 76.9396 },
        { name: 'Kodagu', lat: 12.3375, lon: 75.8069 },
    ],
    'Tamil Nadu': [
        { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
        { name: 'Coimbatore', lat: 11.0168, lon: 76.9558 },
        { name: 'Madurai', lat: 9.9252, lon: 78.1198 },
        { name: 'Tiruchirappalli', lat: 10.7905, lon: 78.7047 },
        { name: 'Salem', lat: 11.6643, lon: 78.1460 },
    ],
    'Maharashtra': [
        { name: 'Mumbai', lat: 19.0760, lon: 72.8777 },
        { name: 'Pune', lat: 18.5204, lon: 73.8567 },
        { name: 'Nagpur', lat: 21.1458, lon: 79.0882 },
        { name: 'Nashik', lat: 19.9975, lon: 73.7898 },
        { name: 'Aurangabad', lat: 19.8762, lon: 75.3433 },
    ],
    'Gujarat': [
        { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714 },
        { name: 'Surat', lat: 21.1702, lon: 72.8311 },
        { name: 'Vadodara', lat: 22.3072, lon: 73.1812 },
        { name: 'Rajkot', lat: 22.3039, lon: 70.8022 },
        { name: 'Bhavnagar', lat: 21.7645, lon: 72.1519 },
    ],
    'Rajasthan': [
        { name: 'Jaipur', lat: 26.9124, lon: 75.7873 },
        { name: 'Jodhpur', lat: 26.2389, lon: 73.0243 },
        { name: 'Udaipur', lat: 24.5854, lon: 73.7125 },
        { name: 'Kota', lat: 25.2138, lon: 75.8648 },
        { name: 'Ajmer', lat: 26.4499, lon: 74.6399 },
    ],
    'Uttar Pradesh': [
        { name: 'Lucknow', lat: 26.8467, lon: 80.9462 },
        { name: 'Kanpur', lat: 26.4499, lon: 80.3319 },
        { name: 'Agra', lat: 27.1767, lon: 78.0081 },
        { name: 'Varanasi', lat: 25.3176, lon: 82.9739 },
        { name: 'Meerut', lat: 28.9845, lon: 77.7064 },
    ],
    'Punjab': [
        { name: 'Ludhiana', lat: 30.9010, lon: 75.8573 },
        { name: 'Amritsar', lat: 31.6340, lon: 74.8723 },
        { name: 'Jalandhar', lat: 31.3260, lon: 75.5762 },
        { name: 'Patiala', lat: 30.3398, lon: 76.3869 },
        { name: 'Bathinda', lat: 30.2110, lon: 74.9455 },
    ],
    'Haryana': [
        { name: 'Faridabad', lat: 28.4089, lon: 77.3178 },
        { name: 'Gurgaon', lat: 28.4595, lon: 77.0266 },
        { name: 'Panipat', lat: 29.3909, lon: 76.9635 },
        { name: 'Ambala', lat: 30.3782, lon: 76.7767 },
        { name: 'Hisar', lat: 29.1492, lon: 75.7217 },
    ],
    'West Bengal': [
        { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
        { name: 'Howrah', lat: 22.5958, lon: 88.2636 },
        { name: 'Durgapur', lat: 23.5204, lon: 87.3119 },
        { name: 'Asansol', lat: 23.6739, lon: 86.9524 },
        { name: 'Siliguri', lat: 26.7271, lon: 88.3953 },
    ],
};

export default function SettingsScreen() {
    const [language, setLanguage] = useState<Language>('en');
    const [userName, setUserName] = useState('');
    const [selectedState, setSelectedState] = useState('');
    const [selectedCity, setSelectedCity] = useState('');
    const [showStateDropdown, setShowStateDropdown] = useState(false);
    const [showCityDropdown, setShowCityDropdown] = useState(false);
    const [stateSearch, setStateSearch] = useState('');
    const [citySearch, setCitySearch] = useState('');
    const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [loading, setLoading] = useState(false);
    const [farmAreaGuntha, setFarmAreaGuntha] = useState(20);
    const [pumpHP, setPumpHP] = useState(5);
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = theme[colorScheme ?? 'light'];

    const t = (en: string, hi: string, kn: string) => getText(language, en, hi, kn);

    // Narrator text - comprehensive description
    const narratorText = t(
        'Settings Page. Here you can update all your profile and farm details. You can change your name at the top. Below that, select your state and city for accurate weather data. You can also update your farm area in Gunthas and pump capacity in Horsepower. These values are used to calculate irrigation recommendations. After making changes, tap Save Settings to update your preferences. The changes will be applied to all other pages in the app.',
        'सेटिंग्स पेज। यहां आप अपनी सभी प्रोफाइल और खेत की जानकारी अपडेट कर सकते हैं। आप शीर्ष पर अपना नाम बदल सकते हैं। उसके नीचे, सटीक मौसम डेटा के लिए अपना राज्य और शहर चुनें। आप गुंठा में खेत का क्षेत्र और हॉर्स पावर में पंप क्षमता भी अपडेट कर सकते हैं। ये मान सिंचाई सिफारिशों की गणना के लिए उपयोग किए जाते हैं। परिवर्तन करने के बाद, अपनी प्राथमिकताएं अपडेट करने के लिए सेटिंग्स सेव करें टैप करें।',
        'ಸೆಟ್ಟಿಂಗ್ಸ್ ಪುಟ. ಇಲ್ಲಿ ನಿಮ್ಮ ಎಲ್ಲಾ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಕೃಷಿ ವಿವರಗಳನ್ನು ನವೀಕರಿಸಬಹುದು. ಮೇಲ್ಭಾಗದಲ್ಲಿ ನಿಮ್ಮ ಹೆಸರನ್ನು ಬದಲಾಯಿಸಬಹುದು. ಅದರ ಕೆಳಗೆ, ನಿಖರವಾದ ಹವಾಮಾನ ಡೇಟಾಗಾಗಿ ನಿಮ್ಮ ರಾಜ್ಯ ಮತ್ತು ನಗರವನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಗುಂಟೆಯಲ್ಲಿ ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ ಮತ್ತು ಹಾರ್ಸ್ ಪವರ್‌ನಲ್ಲಿ ಪಂಪ್ ಸಾಮರ್ಥ್ಯವನ್ನು ಸಹ ನವೀಕರಿಸಬಹುದು. ಈ ಮೌಲ್ಯಗಳನ್ನು ನೀರಾವರಿ ಶಿಫಾರಸುಗಳನ್ನು ಲೆಕ್ಕಾಚಾರ ಮಾಡಲು ಬಳಸಲಾಗುತ್ತದೆ. ಬದಲಾವಣೆಗಳನ್ನು ಮಾಡಿದ ನಂತರ, ನಿಮ್ಮ ಆದ್ಯತೆಗಳನ್ನು ನವೀಕರಿಸಲು ಸೆಟ್ಟಿಂಗ್ಸ್ ಉಳಿಸಿ ಟ್ಯಾಪ್ ಮಾಡಿ.'
    );

    const states = Object.keys(INDIAN_LOCATIONS);
    const cities = selectedState && selectedState in INDIAN_LOCATIONS 
        ? INDIAN_LOCATIONS[selectedState as keyof typeof INDIAN_LOCATIONS] 
        : [];

    const filteredStates = states.filter(s => 
        s.toLowerCase().includes(stateSearch.toLowerCase())
    );
    
    const filteredCities = cities.filter((c) => 
        c.name.toLowerCase().includes(citySearch.toLowerCase())
    );

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const name = await AsyncStorage.getItem('userName');
            const locationData = await AsyncStorage.getItem('userLocation');
            const farmArea = await AsyncStorage.getItem('farmArea');
            const pumpCapacity = await AsyncStorage.getItem('pumpHP');
            
            if (name) setUserName(name);
            if (farmArea) setFarmAreaGuntha(parseInt(farmArea));
            if (pumpCapacity) setPumpHP(parseFloat(pumpCapacity));
            
            if (locationData) {
                const loc = JSON.parse(locationData);
                if (loc.state && loc.city) {
                    setSelectedState(loc.state);
                    setStateSearch(loc.state);
                    setSelectedCity(loc.city);
                    setCitySearch(loc.city);
                }
                if (loc.latitude && loc.longitude) {
                    setLocation({ latitude: loc.latitude, longitude: loc.longitude });
                }
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    };

    const handleStateSelect = (state: string) => {
        setSelectedState(state);
        setStateSearch(state);
        setShowStateDropdown(false);
        setSelectedCity('');
        setCitySearch('');
    };

    const handleCitySelect = (city: { name: string; lat: number; lon: number }) => {
        setSelectedCity(city.name);
        setCitySearch(city.name);
        setShowCityDropdown(false);
        setLocation({ latitude: city.lat, longitude: city.lon });
    };

    const useGPS = async () => {
        setLoading(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            
            if (status !== 'granted') {
                Alert.alert(
                    t('Permission Denied', 'अनुमति नहीं मिली', 'ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ'),
                    t('Location permission denied.', 'स्थान अनुमति नहीं मिली।', 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ.')
                );
                setLoading(false);
                return;
            }

            const currentLocation = await Location.getCurrentPositionAsync({});
            const coords = {
                latitude: currentLocation.coords.latitude,
                longitude: currentLocation.coords.longitude,
            };
            
            setLocation(coords);
            console.log('📍 GPS Coordinates:', coords);
            
            // Calculate distance between two coordinates (Haversine formula)
            const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
                const R = 6371; // Earth's radius in km
                const dLat = (lat2 - lat1) * Math.PI / 180;
                const dLon = (lon2 - lon1) * Math.PI / 180;
                const a = 
                    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                    Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                return R * c;
            };
            
            // Find nearest city across all states
            let nearestCity = null;
            let nearestState = null;
            let minDistance = Infinity;
            
            for (const [state, cities] of Object.entries(INDIAN_LOCATIONS)) {
                for (const city of cities) {
                    const distance = calculateDistance(
                        coords.latitude,
                        coords.longitude,
                        city.lat,
                        city.lon
                    );
                    
                    if (distance < minDistance) {
                        minDistance = distance;
                        nearestCity = city;
                        nearestState = state;
                    }
                }
            }
            
            console.log('🎯 Nearest city:', nearestCity?.name, 'in', nearestState, `(${minDistance.toFixed(2)} km away)`);
            
            if (nearestCity && nearestState) {
                setSelectedState(nearestState);
                setStateSearch(nearestState);
                setSelectedCity(nearestCity.name);
                setCitySearch(nearestCity.name);
                
                // Update location to exact city coordinates for accuracy
                setLocation({ latitude: nearestCity.lat, longitude: nearestCity.lon });
            }
            
            Alert.alert(
                t('Location Found ✓', 'स्थान प्राप्त हुआ ✓', 'ಸ್ಥಳ ಸಿಕ್ಕಿದೆ ✓'),
                t(
                    `${nearestCity?.name}, ${nearestState} (${minDistance.toFixed(1)} km away)`,
                    `${nearestCity?.name}, ${nearestState} (${minDistance.toFixed(1)} किमी दूर)`,
                    `${nearestCity?.name}, ${nearestState} (${minDistance.toFixed(1)} ಕಿಮೀ ದೂರ)`
                )
            );
        } catch (error) {
            console.error('Location error:', error);
            Alert.alert(
                t('Error', 'त्रुटि', 'ದೋಷ'),
                t('Problem getting location.', 'स्थान प्राप्त करने में समस्या।', 'ಸ್ಥಳ ಪಡೆಯುವಲ್ಲಿ ಸಮಸ್ಯೆ.')
            );
        } finally {
            setLoading(false);
        }
    };

    const saveSettings = async () => {
        if (!userName.trim()) {
            Alert.alert(
                t('Name Required', 'नाम आवश्यक है', 'ಹೆಸರು ಅಗತ್ಯ'),
                t('Please enter your name', 'कृपया अपना नाम दर्ज करें', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರು ನಮೂದಿಸಿ')
            );
            return;
        }

        if (!selectedState || !selectedCity || !location) {
            Alert.alert(
                t('Location Required', 'स्थान आवश्यक है', 'ಸ್ಥಳ ಅಗತ್ಯ'),
                t('Please select state and city', 'कृपया राज्य और शहर चुनें', 'ದಯವಿಟ್ಟು ರಾಜ್ಯ ಮತ್ತು ನಗರ ಆಯ್ಕೆಮಾಡಿ')
            );
            return;
        }

        try {
            await AsyncStorage.setItem('userName', userName.trim());
            await AsyncStorage.setItem('farmArea', farmAreaGuntha.toString());
            await AsyncStorage.setItem('pumpHP', pumpHP.toString());
            
            const locationData = {
                state: selectedState,
                city: selectedCity,
                latitude: location.latitude,
                longitude: location.longitude,
            };
            await AsyncStorage.setItem('userLocation', JSON.stringify(locationData));

            Alert.alert(
                t('Saved ✓', 'सहेजा गया ✓', 'ಉಳಿಸಲಾಗಿದೆ ✓'),
                t('Settings updated successfully', 'सेटिंग्स सफलतापूर्वक अपडेट हो गईं', 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ'),
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error) {
            console.error('Error saving settings:', error);
            Alert.alert(
                t('Error', 'त्रुटि', 'ದೋಷ'),
                t('Problem saving settings', 'सेटिंग्स सहेजने में समस्या', 'ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸುವಲ್ಲಿ ಸಮಸ್ಯೆ')
            );
        }
    };

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.container, { backgroundColor: colors.background }]}
        >
            <ScrollView 
                style={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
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
                    {t('Settings', 'सेटिंग्स', 'ಸೆಟ್ಟಿಂಗ್ಸ್')}
                </Text>
                <Text style={styles.headerSubtitle}>
                    {t('Customize your farming experience', 'अपना खेती अनुभव अनुकूलित करें', 'ನಿಮ್ಮ ಕೃಷಿ ಅನುಭವವನ್ನು ಕಸ್ಟಮೈಸ್ ಮಾಡಿ')}
                </Text>
            </LinearGradient>

            <View style={styles.content}>
                {/* Name Section */}
                <View style={[styles.section, { backgroundColor: colors.card }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {t('👤 Name', '👤 नाम', '👤 ಹೆಸರು')}
                    </Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
                        placeholder={t('Enter your name', 'अपना नाम दर्ज करें', 'ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ')}
                        value={userName}
                        onChangeText={setUserName}
                        placeholderTextColor={colors.textMuted}
                    />
                </View>

                {/* Location Section */}
                <View style={[styles.section, { backgroundColor: colors.card }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {t('📍 Location', '📍 स्थान', '📍 ಸ್ಥಳ')}
                    </Text>

                    <TouchableOpacity 
                        style={[styles.gpsButton, { backgroundColor: colors.primary }]}
                        onPress={useGPS}
                        disabled={loading}
                    >
                        <FontAwesome name="location-arrow" size={18} color="white" />
                        <Text style={styles.gpsButtonText}>
                            {t('Get Location from GPS', 'GPS से स्थान प्राप्त करें', 'GPS ನಿಂದ ಸ್ಥಳ ಪಡೆಯಿರಿ')}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.divider}>
                        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                        <Text style={[styles.dividerText, { color: colors.textMuted }]}>{t('OR', 'या', 'ಅಥವಾ')}</Text>
                        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                    </View>

                    {/* State Dropdown */}
                    <Text style={[styles.label, { color: colors.text }]}>{t('State *', 'राज्य *', 'ರಾಜ್ಯ *')}</Text>
                    <TouchableOpacity 
                        style={[styles.dropdown, { backgroundColor: colors.background, borderColor: colors.border }]}
                        onPress={() => setShowStateDropdown(!showStateDropdown)}
                    >
                        <TextInput
                            style={[styles.dropdownInput, { color: colors.text }]}
                            placeholder={t('Select or type state', 'राज्य चुनें या टाइप करें', 'ರಾಜ್ಯ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ')}
                            value={stateSearch}
                            onChangeText={(text) => {
                                setStateSearch(text);
                                setShowStateDropdown(true);
                            }}
                            placeholderTextColor={colors.textMuted}
                        />
                        <FontAwesome name={showStateDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.primary} />
                    </TouchableOpacity>

                    {showStateDropdown && (
                        <View style={styles.dropdownList}>
                            <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled showsVerticalScrollIndicator>
                                {filteredStates.map((item) => (
                                    <TouchableOpacity
                                        key={item}
                                        style={styles.dropdownItem}
                                        onPress={() => handleStateSelect(item)}
                                    >
                                        <Text style={styles.dropdownItemText}>{item}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* City Dropdown */}
                    <Text style={[styles.label, { color: colors.text }, !selectedState && { color: colors.textMuted }]}>
                        {t('City/District *', 'शहर/जिला *', 'ನಗರ/ಜಿಲ್ಲೆ *')}
                    </Text>
                    <TouchableOpacity 
                        style={[styles.dropdown, { backgroundColor: colors.background, borderColor: colors.border }, !selectedState && styles.dropdownDisabled]}
                        onPress={() => selectedState && setShowCityDropdown(!showCityDropdown)}
                        disabled={!selectedState}
                    >
                        <TextInput
                            style={[styles.dropdownInput, { color: colors.text }]}
                            placeholder={t('Select or type city', 'शहर चुनें या टाइप करें', 'ನಗರ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ')}
                            value={citySearch}
                            onChangeText={(text) => {
                                setCitySearch(text);
                                setShowCityDropdown(true);
                            }}
                            placeholderTextColor={colors.textMuted}
                            editable={!!selectedState}
                        />
                        <FontAwesome name={showCityDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.primary} />
                    </TouchableOpacity>

                    {showCityDropdown && selectedState && (
                        <View style={styles.dropdownList}>
                            <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled showsVerticalScrollIndicator>
                                {filteredCities.map((item) => (
                                    <TouchableOpacity
                                        key={item.name}
                                        style={styles.dropdownItem}
                                        onPress={() => handleCitySelect(item)}
                                    >
                                        <Text style={styles.dropdownItemText}>{item.name}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {location && selectedState && selectedCity && (
                        <View style={styles.locationBox}>
                            <FontAwesome name="check-circle" size={20} color="#006400" />
                            <View style={styles.locationInfo}>
                                <Text style={styles.locationText}>
                                    ✓ {selectedCity}, {selectedState}
                                </Text>
                                <Text style={styles.coordsText}>
                                    {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°
                                </Text>
                            </View>
                        </View>
                    )}
                </View>

                {/* Farm Details Section */}
                <View style={[styles.section, { backgroundColor: colors.card }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {t('🚜 Farm Details', '🚜 खेत की जानकारी', '🚜 ಕೃಷಿ ವಿವರಗಳು')}
                    </Text>
                    
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>
                        {t('Farm Area (Guntha)', 'जमीन (गुंठा)', 'ಕೃಷಿ ಕ್ಷೇತ್ರ (ಗುಂಟ)')}
                    </Text>
                    <View style={styles.optionsRow}>
                        {[10, 20, 40, 80, 120, 160].map((g) => (
                            <TouchableOpacity
                                key={g}
                                style={[styles.optionChip, farmAreaGuntha === g && styles.optionChipSelected]}
                                onPress={() => setFarmAreaGuntha(g)}
                            >
                                <Text style={[styles.optionChipText, farmAreaGuntha === g && styles.optionChipTextSelected]}>{g}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <Text style={[styles.conversionHint, { color: colors.primary }]}>
                        ≈ {(farmAreaGuntha / 40).toFixed(2)} {t('Acres', 'एकड़', 'ಎಕರೆ')}
                    </Text>

                    <Text style={[styles.fieldLabel, { marginTop: 15, color: colors.text }]}>
                        {t('Pump Capacity (HP)', 'पंप क्षमता (HP)', 'ಪಂಪ್ ಸामर्थ्य (HP)')}
                    </Text>
                    <View style={styles.optionsRow}>
                        {[1, 3, 5, 7.5, 10, 15].map((hp) => (
                            <TouchableOpacity
                                key={hp}
                                style={[styles.optionChip, pumpHP === hp && styles.optionChipSelected]}
                                onPress={() => setPumpHP(hp)}
                            >
                                <Text style={[styles.optionChipText, pumpHP === hp && styles.optionChipTextSelected]}>{hp}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <Text style={[styles.conversionHint, { color: colors.primary }]}>
                        ≈ {(pumpHP * 2500).toLocaleString()} {t('liters/hour', 'लीटर/घंटा', 'ಲೀಟರ್/ಗಂಟೆ')}
                    </Text>
                </View>

                {/* Save Button */}
                <TouchableOpacity 
                    style={[styles.saveButton, { backgroundColor: colors.primary }, (!userName.trim() || !location) && styles.buttonDisabled]} 
                    onPress={saveSettings}
                    disabled={!userName.trim() || !location}
                >
                    <FontAwesome name="save" size={20} color="white" />
                    <Text style={styles.saveButtonText}>
                        {t('Save Changes', 'सहेजें', 'ಉಳಿಸಿ')}
                    </Text>
                </TouchableOpacity>
            </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flex: 1,
    },
    header: {
        paddingTop: 60,
        paddingBottom: 25,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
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
        fontSize: 28,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 5,
    },
    headerSubtitle: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.8)',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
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
        padding: 20,
    },
    section: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#006400',
        marginBottom: 15,
    },
    input: {
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingVertical: 12,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    gpsButton: {
        backgroundColor: '#006400',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginBottom: 15,
    },
    gpsButtonText: {
        color: 'white',
        fontSize: 15,
        fontWeight: 'bold',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 15,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#ddd',
    },
    dividerText: {
        marginHorizontal: 10,
        color: '#999',
        fontSize: 13,
    },
    label: {
        fontSize: 14,
        color: '#333',
        marginBottom: 8,
        marginTop: 10,
        fontWeight: '600',
    },
    labelDisabled: {
        color: '#999',
    },
    dropdown: {
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        marginBottom: 5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    dropdownDisabled: {
        backgroundColor: '#e0e0e0',
    },
    dropdownInput: {
        flex: 1,
        fontSize: 16,
        color: '#333',
        padding: 0,
    },
    dropdownList: {
        backgroundColor: 'white',
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#ddd',
        maxHeight: 200,
        overflow: 'hidden',
    },
    dropdownItem: {
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    dropdownItemText: {
        fontSize: 15,
        color: '#333',
    },
    locationBox: {
        backgroundColor: 'rgba(0, 100, 0, 0.1)',
        padding: 15,
        borderRadius: 12,
        marginTop: 15,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderWidth: 1,
        borderColor: '#006400',
    },
    locationInfo: {
        flex: 1,
    },
    locationText: {
        color: '#006400',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    coordsText: {
        color: '#666',
        fontSize: 13,
    },
    saveButton: {
        backgroundColor: '#006400',
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 25,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginTop: 10,
    },
    buttonDisabled: {
        backgroundColor: '#ccc',
    },
    saveButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    fieldLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 10,
    },
    optionsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    optionChip: {
        backgroundColor: '#f0f0f0',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: '#e0e0e0',
    },
    optionChipSelected: {
        backgroundColor: '#006400',
        borderColor: '#006400',
    },
    optionChipText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    optionChipTextSelected: {
        color: 'white',
    },
    conversionHint: {
        fontSize: 12,
        color: '#006400',
        marginTop: 8,
        fontWeight: '500',
    },
});

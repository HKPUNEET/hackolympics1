import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Major Indian cities with coordinates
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

export default function LocationScreen() {
    const [loading, setLoading] = useState(false);
    const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [selectedState, setSelectedState] = useState('');
    const [selectedCity, setSelectedCity] = useState('');
    const [showStateDropdown, setShowStateDropdown] = useState(false);
    const [showCityDropdown, setShowCityDropdown] = useState(false);
    const [stateSearch, setStateSearch] = useState('');
    const [citySearch, setCitySearch] = useState('');
    const [isHindi, setIsHindi] = useState(false);
    const router = useRouter();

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

    const requestLocation = async () => {
        setLoading(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            
            if (status !== 'granted') {
                Alert.alert(
                    isHindi ? 'अनुमति नहीं मिली' : 'Permission Denied',
                    isHindi ? 'स्थान अनुमति नहीं मिली। कृपया मैन्युअल रूप से चुनें।' : 'Location permission denied. Please select manually.'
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
                isHindi ? 'स्थान प्राप्त हुआ ✓' : 'Location Found ✓',
                isHindi 
                    ? `${nearestCity?.name}, ${nearestState} (${minDistance.toFixed(1)} किमी दूर)`
                    : `${nearestCity?.name}, ${nearestState} (${minDistance.toFixed(1)} km away)`
            );
        } catch (error) {
            console.error('Location error:', error);
            Alert.alert(
                isHindi ? 'त्रुटि' : 'Error',
                isHindi ? 'स्थान प्राप्त करने में समस्या।' : 'Problem getting location.'
            );
        } finally {
            setLoading(false);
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
        
        // Set location coordinates
        const coords = { latitude: city.lat, longitude: city.lon };
        setLocation(coords);
    };

    const handleNext = async () => {
        if (!selectedState || !selectedCity || !location) {
            Alert.alert(
                isHindi ? 'राज्य और शहर चुनें' : 'Select State & City',
                isHindi ? 'कृपया राज्य और शहर दोनों चुनें' : 'Please select both state and city'
            );
            return;
        }

        const locationData = {
            state: selectedState,
            city: selectedCity,
            latitude: location.latitude,
            longitude: location.longitude,
        };
        
        await AsyncStorage.setItem('userLocation', JSON.stringify(locationData));
        router.push('/onboarding/farm-details');
    };

    const handleSkip = () => {
        router.push('/onboarding/farm-details');
    };

    return (
        <KeyboardAvoidingView 
            style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.scrollContent}>
            <TouchableOpacity style={styles.langToggle} onPress={() => setIsHindi(!isHindi)}>
                <FontAwesome name="language" size={16} color="#006400" />
                <Text style={styles.langToggleText}>{isHindi ? 'EN' : 'हिं'}</Text>
            </TouchableOpacity>

            <View style={styles.content}>
                <Text style={styles.title}>📍 {isHindi ? 'आपका स्थान' : 'Your Location'}</Text>
                <Text style={styles.subtitle}>
                    {isHindi ? 'हमें आपका स्थान बताएं' : 'Tell us where you are from'}
                </Text>

                {/* GPS Button */}
                <TouchableOpacity 
                    style={[styles.gpsButton, loading && styles.buttonDisabled]} 
                    onPress={requestLocation}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <FontAwesome name="location-arrow" size={20} color="white" />
                            <Text style={styles.gpsButtonText}>
                                {isHindi ? 'GPS से स्थान प्राप्त करें' : 'Get Location from GPS'}
                            </Text>
                        </>
                    )}
                </TouchableOpacity>

                <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>{isHindi ? 'या मैन्युअल चुनें' : 'OR Select Manually'}</Text>
                    <View style={styles.dividerLine} />
                </View>

                {/* State Dropdown */}
                <Text style={styles.label}>{isHindi ? 'राज्य *' : 'State *'}</Text>
                <TouchableOpacity 
                    style={styles.dropdown}
                    onPress={() => setShowStateDropdown(!showStateDropdown)}
                >
                    <TextInput
                        style={styles.dropdownInput}
                        placeholder={isHindi ? 'राज्य चुनें या टाइप करें' : 'Select or type state'}
                        value={stateSearch}
                        onChangeText={(text) => {
                            setStateSearch(text);
                            setShowStateDropdown(true);
                        }}
                        placeholderTextColor="#999"
                    />
                    <FontAwesome name={showStateDropdown ? "chevron-up" : "chevron-down"} size={16} color="#006400" />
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
                <Text style={[styles.label, !selectedState && styles.labelDisabled]}>
                    {isHindi ? 'शहर/जिला *' : 'City/District *'}
                </Text>
                <TouchableOpacity 
                    style={[styles.dropdown, !selectedState && styles.dropdownDisabled]}
                    onPress={() => selectedState && setShowCityDropdown(!showCityDropdown)}
                    disabled={!selectedState}
                >
                    <TextInput
                        style={styles.dropdownInput}
                        placeholder={isHindi ? 'शहर चुनें या टाइप करें' : 'Select or type city'}
                        value={citySearch}
                        onChangeText={(text) => {
                            setCitySearch(text);
                            setShowCityDropdown(true);
                        }}
                        placeholderTextColor="#999"
                        editable={!!selectedState}
                    />
                    <FontAwesome name={showCityDropdown ? "chevron-up" : "chevron-down"} size={16} color="#006400" />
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

                <TouchableOpacity 
                    onPress={handleNext}
                    disabled={!location || !selectedState || !selectedCity}
                >
                    <LinearGradient
                        colors={(location && selectedState && selectedCity) ? ['#006400', '#00796B'] : ['#ccc', '#aaa']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.button}
                    >
                        <Text style={styles.buttonText}>{isHindi ? 'आगे बढ़ें →' : 'Next →'}</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleSkip}>
                    <Text style={styles.skipText}>{isHindi ? 'अभी छोड़ें' : 'Skip for now'}</Text>
                </TouchableOpacity>

                <View style={styles.progressContainer}>
                    <View style={styles.progressDot} />
                    <View style={[styles.progressDot, styles.progressDotActive]} />
                    <View style={styles.progressDot} />
                    <View style={styles.progressDot} />
                </View>
            </View>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollContent: {
        flex: 1,
    },
    langToggle: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: 'white',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#006400',
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    langToggleText: {
        color: '#006400',
        fontSize: 14,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        paddingHorizontal: 30,
        paddingTop: 120,
        paddingBottom: 40,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#006400',
        marginBottom: 10,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 18,
        color: '#333',
        marginBottom: 30,
        textAlign: 'center',
    },
    gpsButton: {
        backgroundColor: '#006400',
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 25,
        width: '100%',
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
        marginBottom: 10,
    },
    gpsButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 25,
        width: '100%',
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#ddd',
    },
    dividerText: {
        marginHorizontal: 15,
        color: '#999',
        fontSize: 14,
        fontWeight: '600',
    },
    label: {
        alignSelf: 'flex-start',
        fontSize: 16,
        color: '#333',
        marginBottom: 8,
        marginTop: 10,
        fontWeight: '600',
    },
    labelDisabled: {
        color: '#999',
    },
    dropdown: {
        width: '100%',
        backgroundColor: 'white',
        borderRadius: 15,
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderWidth: 2,
        borderColor: '#006400',
        marginBottom: 5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    dropdownDisabled: {
        backgroundColor: '#f0f0f0',
        borderColor: '#ccc',
    },
    dropdownInput: {
        flex: 1,
        fontSize: 16,
        color: '#333',
        padding: 0,
    },
    dropdownList: {
        backgroundColor: 'white',
        borderRadius: 15,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#006400',
        maxHeight: 200,
        overflow: 'hidden',
    },
    dropdownItem: {
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    dropdownItemText: {
        fontSize: 16,
        color: '#333',
    },
    button: {
        backgroundColor: '#006400',
        paddingHorizontal: 40,
        paddingVertical: 15,
        borderRadius: 25,
        width: '100%',
        alignItems: 'center',
        marginTop: 20,
    },
    buttonDisabled: {
        backgroundColor: '#ccc',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    locationBox: {
        backgroundColor: 'rgba(0, 100, 0, 0.1)',
        padding: 15,
        borderRadius: 15,
        marginTop: 15,
        width: '100%',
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
    skipText: {
        color: '#999',
        fontSize: 16,
        marginTop: 15,
        textDecorationLine: 'underline',
        textAlign: 'center',
    },
    progressContainer: {
        flexDirection: 'row',
        marginTop: 40,
        gap: 10,
        justifyContent: 'center',
    },
    progressDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#ccc',
    },
    progressDotActive: {
        backgroundColor: '#006400',
    },
});

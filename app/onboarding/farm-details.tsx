import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Common farm sizes in Karnataka (in Gunthas)
const GUNTHA_OPTIONS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 160, 200];

// Common pump HP options in Karnataka
const HP_OPTIONS = [1, 2, 3, 5, 7.5, 10, 12.5, 15];

export default function FarmDetailsScreen() {
    const [selectedGuntha, setSelectedGuntha] = useState<number | null>(null);
    const [selectedHP, setSelectedHP] = useState<number | null>(null);
    const [language, setLanguage] = useState<'en' | 'hi' | 'kn'>('en');
    const router = useRouter();

    const getText = (en: string, hi: string, kn: string) => {
        switch (language) {
            case 'hi': return hi;
            case 'kn': return kn;
            default: return en;
        }
    };

    const cycleLanguage = () => {
        if (language === 'en') setLanguage('hi');
        else if (language === 'hi') setLanguage('kn');
        else setLanguage('en');
    };

    const handleNext = async () => {
        if (!selectedGuntha || !selectedHP) {
            Alert.alert(
                getText('Required', 'आवश्यक', 'ಅಗತ್ಯವಿದೆ'),
                getText(
                    'Please select both farm area and pump capacity',
                    'कृपया खेत का क्षेत्र और पंप क्षमता दोनों चुनें',
                    'ದಯವಿಟ್ಟು ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ ಮತ್ತು ಪಂಪ್ ಸಾಮರ್ಥ್ಯ ಎರಡನ್ನೂ ಆಯ್ಕೆಮಾಡಿ'
                )
            );
            return;
        }

        try {
            await AsyncStorage.setItem('farmArea', selectedGuntha.toString());
            await AsyncStorage.setItem('pumpHP', selectedHP.toString());
            router.push('/onboarding/camera');
        } catch (error) {
            console.error('Error saving farm details:', error);
            Alert.alert(
                getText('Error', 'त्रुटि', 'ದೋಷ'),
                getText('Problem saving data', 'डेटा सहेजने में समस्या', 'ಡೇಟಾ ಉಳಿಸುವಲ್ಲಿ ಸಮಸ್ಯೆ')
            );
        }
    };

    const handleSkip = () => {
        // Set defaults if skipped
        AsyncStorage.setItem('farmArea', '20'); // 20 gunthas = 0.5 acre default
        AsyncStorage.setItem('pumpHP', '5'); // 5 HP default
        router.push('/onboarding/camera');
    };

    return (
        <View style={styles.container}>
            {/* Language Toggle */}
            <TouchableOpacity style={styles.langToggle} onPress={cycleLanguage}>
                <FontAwesome name="language" size={16} color="#006400" />
                <Text style={styles.langToggleText}>
                    {language === 'en' ? 'EN' : language === 'hi' ? 'हिं' : 'ಕನ್'}
                </Text>
            </TouchableOpacity>

            <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    <Text style={styles.title}>🚜 {getText('Farm Details', 'खेत की जानकारी', 'ಜಮೀನಿನ ವಿವರ')}</Text>
                    <Text style={styles.subtitle}>
                        {getText(
                            'Help us give better irrigation advice',
                            'बेहतर सिंचाई सलाह के लिए मदद करें',
                            'ಉತ್ತಮ ನೀರಾವರಿ ಸಲಹೆಗಾಗಿ ಸಹಾಯ ಮಾಡಿ'
                        )}
                    </Text>

                    {/* Farm Area Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            🌾 {getText('Farm Area', 'खेत का क्षेत्र', 'ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ')}
                        </Text>
                        <Text style={styles.sectionSubtitle}>
                            {getText('Select in Gunthas', 'गुंठा में चुनें', 'ಗುಂಟೆಯಲ್ಲಿ ಆಯ್ಕೆಮಾಡಿ')}
                        </Text>
                        <View style={styles.optionsGrid}>
                            {GUNTHA_OPTIONS.map((guntha) => (
                                <TouchableOpacity
                                    key={guntha}
                                    style={[
                                        styles.optionButton,
                                        selectedGuntha === guntha && styles.optionButtonSelected
                                    ]}
                                    onPress={() => setSelectedGuntha(guntha)}
                                >
                                    <Text style={[
                                        styles.optionText,
                                        selectedGuntha === guntha && styles.optionTextSelected
                                    ]}>
                                        {guntha}
                                    </Text>
                                    <Text style={[
                                        styles.optionUnit,
                                        selectedGuntha === guntha && styles.optionTextSelected
                                    ]}>
                                        {getText('Guntha', 'गुंठा', 'ಗುಂಟೆ')}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        {selectedGuntha && (
                            <Text style={styles.conversionText}>
                                ≈ {(selectedGuntha / 40).toFixed(2)} {getText('Acres', 'एकड़', 'ಎಕರೆ')}
                            </Text>
                        )}
                    </View>

                    {/* Pump Capacity Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            ⚡ {getText('Pump Capacity', 'पंप क्षमता', 'ಪಂಪ್ ಸಾಮರ್ಥ್ಯ')}
                        </Text>
                        <Text style={styles.sectionSubtitle}>
                            {getText('Select Horsepower (HP)', 'हॉर्स पावर चुनें', 'ಹಾರ್ಸ್ ಪವರ್ ಆಯ್ಕೆಮಾಡಿ')}
                        </Text>
                        <View style={styles.optionsGrid}>
                            {HP_OPTIONS.map((hp) => (
                                <TouchableOpacity
                                    key={hp}
                                    style={[
                                        styles.optionButton,
                                        selectedHP === hp && styles.optionButtonSelected
                                    ]}
                                    onPress={() => setSelectedHP(hp)}
                                >
                                    <Text style={[
                                        styles.optionText,
                                        selectedHP === hp && styles.optionTextSelected
                                    ]}>
                                        {hp}
                                    </Text>
                                    <Text style={[
                                        styles.optionUnit,
                                        selectedHP === hp && styles.optionTextSelected
                                    ]}>
                                        HP
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        {selectedHP && (
                            <Text style={styles.conversionText}>
                                ≈ {(selectedHP * 2500).toLocaleString()} {getText('liters/hour', 'लीटर/घंटा', 'ಲೀಟರ್/ಗಂಟೆ')}
                            </Text>
                        )}
                    </View>

                    {/* Next Button */}
                    <TouchableOpacity
                        onPress={handleNext}
                        disabled={!selectedGuntha || !selectedHP}
                    >
                        <LinearGradient
                            colors={(selectedGuntha && selectedHP) ? ['#006400', '#00796B'] : ['#ccc', '#aaa']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.button}
                        >
                            <Text style={styles.buttonText}>
                                {getText('Next →', 'आगे बढ़ें →', 'ಮುಂದೆ →')}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* Skip Option */}
                    <TouchableOpacity onPress={handleSkip}>
                        <Text style={styles.skipText}>
                            {getText('Skip for now', 'अभी छोड़ें', 'ಈಗ ಬಿಡಿ')}
                        </Text>
                    </TouchableOpacity>

                    {/* Progress Dots */}
                    <View style={styles.progressContainer}>
                        <View style={styles.progressDot} />
                        <View style={styles.progressDot} />
                        <View style={[styles.progressDot, styles.progressDotActive]} />
                        <View style={styles.progressDot} />
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    langToggle: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: 'white',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#006400',
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    langToggleText: {
        color: '#006400',
        fontSize: 14,
        fontWeight: '600',
    },
    scrollContent: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 25,
        paddingTop: 100,
        paddingBottom: 40,
        alignItems: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#006400',
        marginBottom: 10,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 30,
        textAlign: 'center',
    },
    section: {
        width: '100%',
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 5,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: '#666',
        marginBottom: 15,
    },
    optionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        justifyContent: 'center',
    },
    optionButton: {
        backgroundColor: '#f0f0f0',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#e0e0e0',
        alignItems: 'center',
        minWidth: 70,
    },
    optionButtonSelected: {
        backgroundColor: '#006400',
        borderColor: '#006400',
    },
    optionText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    optionTextSelected: {
        color: 'white',
    },
    optionUnit: {
        fontSize: 11,
        color: '#666',
        marginTop: 2,
    },
    conversionText: {
        marginTop: 15,
        fontSize: 14,
        color: '#006400',
        textAlign: 'center',
        fontWeight: '500',
    },
    button: {
        backgroundColor: '#006400',
        paddingHorizontal: 40,
        paddingVertical: 15,
        borderRadius: 25,
        width: '100%',
        alignItems: 'center',
        marginTop: 10,
    },
    buttonDisabled: {
        backgroundColor: '#ccc',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    skipText: {
        color: '#666',
        fontSize: 16,
        marginTop: 20,
        textDecorationLine: 'underline',
    },
    progressContainer: {
        flexDirection: 'row',
        marginTop: 40,
        gap: 10,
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

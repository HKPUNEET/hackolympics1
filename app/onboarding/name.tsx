import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, useColorScheme, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import LanguageToggle from '../../components/LanguageToggle';
import Narrator from '../../components/Narrator';
import { theme as AppTheme } from '../../constants/Colors';

export default function NameScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const colors = isDark ? AppTheme.dark : AppTheme.light;
    
    const [name, setName] = useState('');
    const [language, setLanguage] = useState<'en' | 'hi' | 'kn'>('en');
    const router = useRouter();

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

    const narratorText = t(
        'Welcome to Kisan AI Guardian. Please enter your name to get started.',
        'किसान एआई गार्जियन में आपका स्वागत है। शुरू करने के लिए अपना नाम दर्ज करें।',
        'ಕಿಸಾನ್ AI ಗಾರ್ಡಿಯನ್‌ಗೆ ಸ್ವಾಗತ. ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.'
    );

    const handleNext = async () => {
        if (!name.trim()) {
            Alert.alert(
                t('Name Required', 'नाम आवश्यक है', 'ಹೆಸರು ಅಗತ್ಯ'),
                t('Please enter your name', 'कृपया अपना नाम दर्ज करें', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ')
            );
            return;
        }

        try {
            await AsyncStorage.setItem('userName', name.trim());
            router.push('/onboarding/location');
        } catch (error) {
            console.error('Error saving name:', error);
            Alert.alert(
                t('Error', 'त्रुटि', 'ದೋಷ'),
                t('Problem saving name', 'नाम सहेजने में समस्या हुई', 'ಹೆಸರು ಉಳಿಸುವಲ್ಲಿ ಸಮಸ್ಯೆ')
            );
        }
    };

    return (
        <KeyboardAvoidingView 
            style={[styles.container, { backgroundColor: colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.headerActions}>
                <Narrator text={narratorText} language={language} size="small" label={false} />
                <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
            </View>

            <View style={styles.content}>
                <Text style={[styles.title, { color: colors.primary }]}>{t('Welcome!', 'स्वागत है!', 'ಸ್ವಾಗತ!')} 🌾</Text>
                <Text style={[styles.subtitle, { color: colors.text }]}>
                    {t('What is your name?', 'आपका नाम क्या है?', 'ನಿಮ್ಮ ಹೆಸರೇನು?')}
                </Text>

                <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.primary, color: colors.text }]}
                    placeholder={t('Enter your name', 'अपना नाम दर्ज करें', 'ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ')}
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    returnKeyType="done"
                    placeholderTextColor={colors.textMuted}
                />

                <TouchableOpacity 
                    onPress={handleNext}
                    disabled={!name.trim()}
                    style={!name.trim() && styles.buttonDisabled}
                >
                    <LinearGradient
                        colors={name.trim() ? ['#006400', '#00796B'] : ['#ccc', '#aaa']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.button}
                    >
                        <Text style={styles.buttonText}>{t('Next →', 'आगे बढ़ें →', 'ಮುಂದೆ →')}</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <View style={styles.progressContainer}>
                    <View style={[styles.progressDot, styles.progressDotActive, { backgroundColor: colors.primary }]} />
                    <View style={[styles.progressDot, { backgroundColor: colors.border }]} />
                    <View style={[styles.progressDot, { backgroundColor: colors.border }]} />
                    <View style={[styles.progressDot, { backgroundColor: colors.border }]} />
                </View>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerActions: {
        position: 'absolute',
        top: 50,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        zIndex: 10,
    },
    langToggle: {
        backgroundColor: 'white',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#006400',
    },
    langToggleText: {
        color: '#006400',
        fontSize: 14,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 20,
        marginBottom: 40,
    },
    input: {
        width: '100%',
        borderRadius: 15,
        paddingHorizontal: 20,
        paddingVertical: 15,
        fontSize: 18,
        borderWidth: 2,
        marginBottom: 30,
    },
    button: {
        backgroundColor: '#006400',
        paddingHorizontal: 40,
        paddingVertical: 15,
        borderRadius: 25,
        width: '100%',
        alignItems: 'center',
    },
    buttonDisabled: {
        backgroundColor: '#ccc',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    progressContainer: {
        flexDirection: 'row',
        marginTop: 50,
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

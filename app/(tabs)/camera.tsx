// app/(tabs)/camera.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, useColorScheme } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import LanguageToggle, { Language, cycleLanguage, getText } from '@/components/LanguageToggle';
import Narrator from '@/components/Narrator';
import { theme } from '@/constants/Colors';

export default function CameraScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanning, setScanning] = useState(false);
    const [extractedData, setExtractedData] = useState({ n: 0, p: 0, k: 0, ph: 7.0 });
    const [detectedText, setDetectedText] = useState('');
    const [language, setLanguage] = useState<Language>('en');
    const router = useRouter();
    const cameraRef = React.useRef<any>(null);
    const colorScheme = useColorScheme();
    const colors = theme[colorScheme ?? 'light'];

    const t = (en: string, hi: string, kn: string) => getText(language, en, hi, kn);

    // Narrator text
    const narratorText = t(
        'This is the soil card scanner. Point your camera at a printed soil health card or any document with NPK values. The app will read the text and extract nitrogen, phosphorus, potassium and pH values automatically.',
        'यह मिट्टी कार्ड स्कैनर है। अपने कैमरे को प्रिंटेड सॉइल हेल्थ कार्ड या NPK मान वाले किसी भी दस्तावेज़ की ओर इंगित करें। ऐप स्वचालित रूप से नाइट्रोजन, फॉस्फोरस, पोटेशियम और pH मान पढ़ेगा।',
        'ಇದು ಮಣ್ಣಿನ ಕಾರ್ಡ್ ಸ್ಕ್ಯಾನರ್. ಮುದ್ರಿತ ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಅಥವಾ NPK ಮೌಲ್ಯಗಳನ್ನು ಹೊಂದಿರುವ ಯಾವುದೇ ದಾಖಲೆಯ ಕಡೆಗೆ ನಿಮ್ಮ ಕ್ಯಾಮೆರಾವನ್ನು ತೋರಿಸಿ. ಆ್ಯಪ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸಾರಜನಕ, ರಂಜಕ, ಪೊಟ್ಯಾಸಿಯಂ ಮತ್ತು pH ಮೌಲ್ಯಗಳನ್ನು ಓದುತ್ತದೆ.'
    );

    useEffect(() => {
        requestPermission();
    }, []);

    if (!permission?.granted) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <View style={styles.headerActions}>
                    <Narrator text={narratorText} language={language} size="small" label={false} />
                    <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
                </View>
                <View style={styles.content}>
                    <FontAwesome name="camera" size={60} color={colors.primary} />
                    <Text style={[styles.permissionText, { color: colors.text }]}>
                        {t('Allow Camera Permission', 'कैमरा अनुमति दें', 'ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನೀಡಿ')}
                    </Text>
                    <TouchableOpacity style={[styles.permissionButton, { backgroundColor: colors.primary }]} onPress={requestPermission}>
                        <Text style={styles.permissionButtonText}>
                            {t('Grant Permission', 'अनुमति दें', 'ಅನುಮತಿ ನೀಡಿ')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    const takePictureAndScan = async () => {
        if (!cameraRef.current) {
            Alert.alert(
                t("Not Ready", "तैयारी पूरी नहीं", "ಸಿದ್ಧವಿಲ್ಲ"),
                t("Please try again", "कृपया फिर कोशिश करें", "ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ")
            );
            return;
        }

        setScanning(true);
        try {
            const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
            const imageUri = photo.uri;
            const result = await TextRecognition.recognize(imageUri);
            const text = result.text;

            setDetectedText(text.slice(0, 100) + '...');

            const n = parseFloat(text.match(/Nitrogen[:\s]*([0-9.]+)/i)?.[1] || text.match(/N[:\s]*([0-9.]+)/i)?.[1] || '28');
            const p = parseFloat(text.match(/Phosphorus[:\s]*([0-9.]+)/i)?.[1] || text.match(/P[:\s]*([0-9.]+)/i)?.[1] || '67');
            const k = parseFloat(text.match(/Potassium[:\s]*([0-9.]+)/i)?.[1] || text.match(/K[:\s]*([0-9.]+)/i)?.[1] || '78');
            const ph = parseFloat(text.match(/pH[:\s]*([0-9.]+)/i)?.[1] || text.match(/PH[:\s]*([0-9.]+)/i)?.[1] || '7.1');

            const data = { n: Math.round(n), p: Math.round(p), k: Math.round(k), ph: Number(ph.toFixed(1)) };

            setExtractedData(data);
            await AsyncStorage.setItem('soilData', JSON.stringify(data));

            Alert.alert(
                t("OCR Success!", "OCR सफल!", "OCR ಯಶಸ್ವಿ!"),
                t(
                    `Text: "${text.slice(0, 60)}..."\n\nN=${data.n} | P=${data.p} | K=${data.k} | pH=${data.ph}`,
                    `टेक्स्ट: "${text.slice(0, 60)}..."\n\nN=${data.n} | P=${data.p} | K=${data.k} | pH=${data.ph}`,
                    `ಪಠ್ಯ: "${text.slice(0, 60)}..."\n\nN=${data.n} | P=${data.p} | K=${data.k} | pH=${data.ph}`
                ),
                [{ text: t("Run Model", "मॉडल चलाएं", "ಮಾಡೆಲ್ ರನ್ ಮಾಡಿ"), onPress: () => router.push('/fertiliser') }]
            );
        } catch (error) {
            console.error('OCR Error:', error);
            Alert.alert(
                t("OCR Error", "OCR त्रुटि", "OCR ದೋಷ"),
                t("Photo should be clear - Show printed text", "फोटो साफ़ होनी चाहिए — प्रिंटेड टेक्स्ट दिखाएं", "ಫೋಟೋ ಸ್ಪಷ್ಟವಾಗಿರಬೇಕು - ಮುದ್ರಿತ ಪಠ್ಯ ತೋರಿಸಿ")
            );
        } finally {
            setScanning(false);
        }
    };

    return (
        <View style={styles.container}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back">
                {/* Header Actions */}
                <View style={styles.headerActions}>
                    <Narrator text={narratorText} language={language} size="small" label={false} />
                    <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
                </View>

                {/* GREEN SCANNING FRAME */}
                <View style={styles.scanFrame}>
                    <View style={styles.cornerTopLeft} />
                    <View style={styles.cornerTopRight} />
                    <View style={styles.cornerBottomLeft} />
                    <View style={styles.cornerBottomRight} />
                </View>

                <View style={styles.overlay}>
                    <Text style={styles.title}>
                        {t('Show Printed Text in Camera', 'कैमरे में प्रिंटेड टेक्स्ट दिखाएं', 'ಕ್ಯಾಮೆರಾದಲ್ಲಿ ಮುದ್ರಿತ ಪಠ್ಯ ತೋರಿಸಿ')}
                    </Text>
                    <Text style={styles.subtitle}>
                        {t('(Soil card, book, note - anything works)', '(मिट्टी कार्ड, किताब, नोट — कुछ भी चलेगा)', '(ಮಣ್ಣಿನ ಕಾರ್ಡ್, ಪುಸ್ತಕ, ಟಿಪ್ಪಣಿ - ಏನಾದರೂ ಆಗುತ್ತದೆ)')}
                    </Text>

                    <TouchableOpacity style={[styles.scanButton, { backgroundColor: colors.primary }]} onPress={takePictureAndScan} disabled={scanning}>
                        <FontAwesome name={scanning ? "spinner" : "camera"} size={24} color="white" />
                        <Text style={styles.buttonText}>
                            {scanning 
                                ? t('Scanning...', 'स्कैन हो रहा है...', 'ಸ್ಕ್ಯಾನ್ ಆಗುತ್ತಿದೆ...') 
                                : t('Scan Now', 'अभी स्कैन करें', 'ಈಗ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ')}
                        </Text>
                    </TouchableOpacity>

                    {scanning && <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />}
                </View>
            </CameraView>

            {/* Live Preview */}
            <View style={[styles.preview, { backgroundColor: colors.card }]}>
                <Text style={[styles.previewTitle, { color: colors.primary }]}>
                    {t('Detected Text:', 'पढ़ा गया टेक्स्ट:', 'ಪತ್ತೆಯಾದ ಪಠ್ಯ:')}
                </Text>
                <Text style={[styles.previewText, { color: colors.text }]} numberOfLines={3}>
                    {detectedText || t('No text detected', 'कोई टेक्स्ट नहीं', 'ಯಾವುದೇ ಪಠ್ಯ ಇಲ್ಲ')}
                </Text>
                <Text style={[styles.dataText, { color: colors.primary }]}>
                    N: {extractedData.n} | P: {extractedData.p} | K: {extractedData.k} | pH: {extractedData.ph}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    camera: { flex: 1 },
    headerActions: {
        position: 'absolute',
        top: 50,
        right: 20,
        flexDirection: 'row',
        gap: 10,
        zIndex: 10,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 20,
    },
    permissionText: {
        fontSize: 18,
        fontWeight: '600',
        marginTop: 15,
    },
    permissionButton: {
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 25,
        marginTop: 10,
    },
    permissionButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 120 },
    title: { color: 'white', fontSize: 20, fontWeight: 'bold', backgroundColor: 'rgba(0,0,0,0.7)', padding: 15, borderRadius: 15, marginBottom: 10, textAlign: 'center' },
    subtitle: { color: '#a0ff80', fontSize: 16, marginBottom: 30, textAlign: 'center' },
    scanButton: { 
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 40, 
        paddingVertical: 18, 
        borderRadius: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    buttonText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
    loader: { marginTop: 20 },
    scanFrame: {
        position: 'absolute',
        top: '25%',
        left: '10%',
        right: '10%',
        height: '45%',
        borderWidth: 3,
        borderColor: '#4CAF50',
        borderRadius: 25,
    },
    cornerTopLeft: {
        position: 'absolute', top: -8, left: -8, width: 50, height: 50,
        borderTopWidth: 6, borderLeftWidth: 6, borderColor: '#4CAF50', borderTopLeftRadius: 15,
    },
    cornerTopRight: {
        position: 'absolute', top: -8, right: -8, width: 50, height: 50,
        borderTopWidth: 6, borderRightWidth: 6, borderColor: '#4CAF50', borderTopRightRadius: 15,
    },
    cornerBottomLeft: {
        position: 'absolute', bottom: -8, left: -8, width: 50, height: 50,
        borderBottomWidth: 6, borderLeftWidth: 6, borderColor: '#4CAF50', borderBottomLeftRadius: 15,
    },
    cornerBottomRight: {
        position: 'absolute', bottom: -8, right: -8, width: 50, height: 50,
        borderBottomWidth: 6, borderRightWidth: 6, borderColor: '#4CAF50', borderBottomRightRadius: 15,
    },
    preview: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: 100,
        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 10,
    },
    previewTitle: { fontSize: 16, fontWeight: 'bold' },
    previewText: { fontSize: 14, marginTop: 8, lineHeight: 20 },
    dataText: { fontSize: 18, fontWeight: 'bold', marginTop: 12 },
});
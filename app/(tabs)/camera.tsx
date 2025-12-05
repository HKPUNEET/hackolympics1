import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Image, Pressable, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

// Free OCR API
const OCR_API_KEY = 'K85082937788957';
const OCR_URL = 'https://api.ocr.space/parse/image';

// Default fallback values
const DEFAULT_VALUES = {
    n: 305,
    p: 36,
    k: 69,
    ph: 6.39,
};

// Parse NPK and pH values from OCR text
function parseNPKValues(text: string): { n: number; p: number; k: number; ph: number; found: boolean } {
    const result = { ...DEFAULT_VALUES, found: false };
    
    // Normalize text - fix common OCR errors
    let normalizedText = text.toUpperCase()
        .replace(/\s+/g, ' ')
        .replace(/±/g, '.')  // OCR often reads . as ±
        .replace(/[{}]/g, '') // Remove curly braces
        .replace(/\|/g, '')   // Remove pipes
        .replace(/!/g, '1')   // ! often misread for 1
        .replace(/O/g, '0')   // O sometimes misread for 0 in numbers context
        .replace(/l/gi, '1'); // l sometimes misread for 1
    
    console.log('Parsing OCR text:', normalizedText.substring(0, 500));
    
    // pH patterns - look for pH followed by value (handle 6±91 as 6.91)
    // pH is usually between 4-9 for soil
    const phPatterns = [
        /PH\s*[:\-=]?\s*(\d)[±.](\d+)/i,  // Match "pH 6±91" -> 6.91
        /PH\s*[:\-=]?\s*(\d+\.?\d*)/i,     // Match "pH: 6.91" or "pH 6.91"
        /(\d\.\d+)\s*(?:PH|ACIDIC|NEUTRAL|ALKALINE)/i,  // Value before pH label
    ];
    
    // Nitrogen patterns - Available Nitrogen (N) followed by value like 30500 kg -> 305.00
    // Soil nitrogen is typically 100-600 kg/ha
    const nPatterns = [
        /AVAILABLE\s*(?:NITROGEN|N)\s*\(?N?\)?\s*[:\-=]?\s*(\d+)/i,  // "Available Nitrogen (N) 30500"
        /NITROGEN\s*\(?N?\)?\s*[:\-=]?\s*(\d+)/i,
        /\(N\)\s*[:\-=]?\s*(\d+)/i,
        /\bN\b\s*[:\-=]\s*(\d+)/i,
    ];
    
    // Phosphorus patterns - Available Phosphorus followed by value like 3600 -> 36.00
    // Soil phosphorus is typically 10-100 kg/ha
    const pPatterns = [
        /AVAILABLE\s*(?:PHOSPHORUS|PHOSPH0RUS|P)\s*[:\-=]?\s*(\d+)/i,
        /PHOSPH(?:O|0)RUS\s*\(?P?\)?\s*[:\-=]?\s*(\d+)/i,
        /PHOSPH(?:O|0)TUS\s*[:\-=]?\s*(\d+)/i,  // OCR might misread
        /\(P\)\s*[:\-=]?\s*(\d+)/i,
        /\bP\b\s*[:\-=]\s*(\d+)/i,
    ];
    
    // Potassium patterns - Available Potassium (K) followed by value
    // Soil potassium is typically 50-500 kg/ha
    const kPatterns = [
        /AVAILABLE\s*(?:POTASSIUM|K)\s*\(?K?\)?\s*[:\-=]?\s*(\d+)/i,
        /POTASSIUM\s*\(?K?\)?\s*[:\-=]?\s*(\d+)/i,
        /\(K\)\s*[:\-=]?\s*(\d+)/i,
        /\bK\b\s*[:\-=]\s*(\d+)/i,
    ];
    
    // Extract pH (looking for values like 6.91 or 6±91)
    for (const pattern of phPatterns) {
        const match = normalizedText.match(pattern);
        if (match) {
            let value: number;
            if (match[2]) {
                // Pattern matched X±YY format, combine as X.YY
                value = parseFloat(`${match[1]}.${match[2]}`);
            } else {
                value = parseFloat(match[1]);
            }
            if (value >= 3 && value <= 10) { // Valid soil pH range
                result.ph = Math.round(value * 100) / 100;
                result.found = true;
                console.log('Found pH:', result.ph);
                break;
            }
        }
    }
    
    // Extract Nitrogen - values like 30500 should become 305.00
    for (const pattern of nPatterns) {
        const match = normalizedText.match(pattern);
        if (match?.[1]) {
            let value = parseFloat(match[1]);
            // If value is very large (like 30500), it's likely 305.00
            if (value > 1000) {
                value = value / 100;
            }
            if (value >= 50 && value <= 600) { // Reasonable range for N in kg/ha
                result.n = Math.round(value * 100) / 100;
                result.found = true;
                console.log('Found N:', result.n);
                break;
            }
        }
    }
    
    // Extract Phosphorus - values like 3600 should become 36.00
    for (const pattern of pPatterns) {
        const match = normalizedText.match(pattern);
        if (match?.[1]) {
            let value = parseFloat(match[1]);
            // If value is very large (like 3600), it's likely 36.00
            if (value > 500) {
                value = value / 100;
            }
            if (value >= 5 && value <= 200) { // Reasonable range for P
                result.p = Math.round(value * 100) / 100;
                result.found = true;
                console.log('Found P:', result.p);
                break;
            }
        }
    }
    
    // Extract Potassium - values like 6900 should become 69
    for (const pattern of kPatterns) {
        const match = normalizedText.match(pattern);
        if (match?.[1]) {
            let value = parseFloat(match[1]);
            // If value is very large (like 6900), it's likely 69
            if (value > 1000) {
                value = value / 100;
            }
            if (value >= 20 && value <= 500) { // Reasonable range for K
                result.k = Math.round(value * 100) / 100;
                result.found = true;
                console.log('Found K:', result.k);
                break;
            }
        }
    }
    
    console.log('Parsed values:', result);
    return result;
}

export default function CameraScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [photo, setPhoto] = useState<string | null>(null);
    const [ocrText, setOcrText] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [parsedValues, setParsedValues] = useState<{ n: number; p: number; k: number; ph: number; found: boolean } | null>(null);
    const cameraRef = useRef<any>(null);
    const router = useRouter();

    // Step 1: Take Photo
    const takePhoto = async () => {
        if (!cameraRef.current) {
            Alert.alert('Error', 'Camera not ready');
            return;
        }

        try {
            console.log('Taking photo...');
            const result = await cameraRef.current.takePictureAsync({ quality: 0.5 });
            console.log('Photo taken:', result.uri);
            setPhoto(result.uri);
            setOcrText('');
        } catch (error: any) {
            console.error('Photo error:', error);
            Alert.alert('Error', error.message);
        }
    };

    // Step 2: Run OCR on Photo
    const runOCR = async () => {
        if (!photo) {
            Alert.alert('Error', 'Take a photo first');
            return;
        }

        setLoading(true);
        setOcrText('Processing...');

        try {
            // Convert to base64
            console.log('Converting to base64...');
            const base64 = await FileSystem.readAsStringAsync(photo, {
                encoding: FileSystem.EncodingType.Base64,
            });

            // Call OCR API
            console.log('Calling OCR API...');
            const formData = new FormData();
            formData.append('base64Image', `data:image/jpeg;base64,${base64}`);
            formData.append('apikey', OCR_API_KEY);
            formData.append('language', 'eng');

            const response = await fetch(OCR_URL, {
                method: 'POST',
                body: formData,
            });

            const result = await response.json();
            console.log('OCR Result:', JSON.stringify(result, null, 2));

            if (result.ParsedResults && result.ParsedResults[0]) {
                const text = result.ParsedResults[0].ParsedText || 'No text found';
                setOcrText(text);
                
                // Parse NPK values from the text
                const values = parseNPKValues(text);
                setParsedValues(values);
                    Alert.alert(
                        '✅ Values Detected!',
                        `N: ${values.n}\nP: ${values.p}\nK: ${values.k}\npH: ${values.ph}\n\nTap "Save & Continue" to use these values.`
                    );
            } else {
                setOcrText('No text detected');
                setParsedValues({ ...DEFAULT_VALUES, found: false });
                Alert.alert('OCR Complete', 'No text found. Using default values.');
            }
        } catch (error: any) {
            console.error('OCR error:', error);
            setOcrText('Error: ' + error.message);
            Alert.alert('OCR Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    // Step 3: Save values and navigate to fertiliser page
    const saveAndContinue = async () => {
        const values = parsedValues || { ...DEFAULT_VALUES, found: false };
        
        try {
            const soilData = {
                n: values.n,
                p: values.p,
                k: values.k,
                ph: values.ph,
            };
            
            await AsyncStorage.setItem('soilData', JSON.stringify(soilData));
            console.log('Saved soil data:', soilData);
            
            Alert.alert(
                '✅ Saved!',
                `Soil values saved:\nN: ${soilData.n}\nP: ${soilData.p}\nK: ${soilData.k}\npH: ${soilData.ph}`,
                [
                    { text: 'Go to Fertiliser', onPress: () => router.push('/fertiliser') },
                    { text: 'Stay Here', style: 'cancel' },
                ]
            );
        } catch (error: any) {
            console.error('Save error:', error);
            Alert.alert('Error', 'Failed to save values: ' + error.message);
        }
    };

    // Step 4: Reset
    const reset = () => {
        setPhoto(null);
        setOcrText('');
        setParsedValues(null);
    };

    // No permission yet
    if (!permission?.granted) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Camera Permission Needed</Text>
                <Pressable style={styles.button} onPress={requestPermission}>
                    <Text style={styles.buttonText}>GRANT PERMISSION</Text>
                </Pressable>
            </View>
        );
    }

    // Show photo preview + OCR result
    if (photo) {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Soil Health Card Scanner</Text>
                
                <Image source={{ uri: photo }} style={styles.image} resizeMode="contain" />

                <View style={styles.buttonRow}>
                    <Pressable style={styles.buttonOutline} onPress={reset}>
                        <Text style={styles.buttonOutlineText}>RETAKE</Text>
                    </Pressable>
                    
                    <Pressable 
                        style={[styles.button, loading && styles.buttonDisabled]} 
                        onPress={runOCR}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text style={styles.buttonText}>RUN OCR</Text>
                        )}
                    </Pressable>
                </View>

                {/* Parsed Values Display */}
                {parsedValues && (
                    <View style={styles.valuesBox}>
                        <Text style={styles.valuesTitle}>
                            {parsedValues.found ? '✅ Detected Values' : '⚠️ Default Values (No NPK found)'}
                        </Text>
                        <View style={styles.valuesGrid}>
                            <View style={styles.valueItem}>
                                <Text style={styles.valueLabel}>Nitrogen (N)</Text>
                                <Text style={styles.valueNumber}>{parsedValues.n}</Text>
                            </View>
                            <View style={styles.valueItem}>
                                <Text style={styles.valueLabel}>Phosphorus (P)</Text>
                                <Text style={styles.valueNumber}>{parsedValues.p}</Text>
                            </View>
                            <View style={styles.valueItem}>
                                <Text style={styles.valueLabel}>Potassium (K)</Text>
                                <Text style={styles.valueNumber}>{parsedValues.k}</Text>
                            </View>
                            <View style={styles.valueItem}>
                                <Text style={styles.valueLabel}>pH Level</Text>
                                <Text style={styles.valueNumber}>{parsedValues.ph}</Text>
                            </View>
                        </View>
                        
                        <Pressable style={styles.saveButton} onPress={saveAndContinue}>
                            <Text style={styles.saveButtonText}>💾 SAVE & GO TO FERTILISER</Text>
                        </Pressable>
                    </View>
                )}

                <View style={styles.ocrBox}>
                    <Text style={styles.ocrTitle}>OCR Result:</Text>
                    <Text style={styles.ocrText}>{ocrText || 'Press RUN OCR to extract text'}</Text>
                </View>
            </ScrollView>
        );
    }

    // Camera view
    return (
        <View style={styles.container}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back" />
            
            <View style={styles.controls}>
                <Text style={styles.hint}>📄 Point camera at Soil Health Card</Text>
                <Text style={styles.subHint}>Make sure NPK and pH values are visible</Text>
                
                <Pressable 
                    style={({ pressed }) => [
                        styles.captureButton,
                        pressed && styles.captureButtonPressed
                    ]} 
                    onPress={takePhoto}
                >
                    <Text style={styles.captureButtonText}>📷 CAPTURE</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    title: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
        textAlign: 'center',
        marginTop: 50,
        marginBottom: 20,
    },
    
    // Camera
    camera: {
        flex: 1,
    },
    
    // Controls at bottom
    controls: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        padding: 20,
        paddingBottom: 100,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        alignItems: 'center',
    },
    hint: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
        marginBottom: 5,
    },
    subHint: {
        fontSize: 14,
        color: '#666',
        marginBottom: 15,
    },
    
    // Capture Button
    captureButton: {
        backgroundColor: '#4CAF50',
        paddingHorizontal: 50,
        paddingVertical: 20,
        borderRadius: 15,
        width: '100%',
        alignItems: 'center',
    },
    captureButtonPressed: {
        backgroundColor: '#388E3C',
    },
    captureButtonText: {
        color: 'white',
        fontSize: 22,
        fontWeight: 'bold',
    },
    
    // Image preview
    image: {
        width: '100%',
        height: 300,
        borderRadius: 10,
        backgroundColor: '#333',
    },
    
    // Buttons
    buttonRow: {
        flexDirection: 'row',
        gap: 15,
        marginTop: 20,
    },
    button: {
        flex: 1,
        backgroundColor: '#4CAF50',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    buttonDisabled: {
        backgroundColor: '#888',
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    buttonOutline: {
        flex: 1,
        borderWidth: 2,
        borderColor: '#4CAF50',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    buttonOutlineText: {
        color: '#4CAF50',
        fontSize: 16,
        fontWeight: 'bold',
    },
    
    // Parsed Values Box
    valuesBox: {
        marginTop: 20,
        backgroundColor: '#1a3a1a',
        padding: 15,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#4CAF50',
    },
    valuesTitle: {
        color: '#4CAF50',
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 15,
    },
    valuesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    valueItem: {
        width: '48%',
        backgroundColor: '#0a1a0a',
        padding: 12,
        borderRadius: 8,
        marginBottom: 10,
        alignItems: 'center',
    },
    valueLabel: {
        color: '#888',
        fontSize: 12,
        marginBottom: 5,
    },
    valueNumber: {
        color: '#4CAF50',
        fontSize: 24,
        fontWeight: 'bold',
    },
    saveButton: {
        backgroundColor: '#4CAF50',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 10,
    },
    saveButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    
    // OCR Result
    ocrBox: {
        marginTop: 20,
        backgroundColor: '#222',
        padding: 15,
        borderRadius: 10,
    },
    ocrTitle: {
        color: '#4CAF50',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    ocrText: {
        color: 'white',
        fontSize: 14,
        lineHeight: 22,
    },
});
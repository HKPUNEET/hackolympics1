import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { FontAwesome } from '@expo/vector-icons';

export default function CameraOnboardingScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isHindi, setIsHindi] = useState(false);
    const cameraRef = React.useRef<any>(null);
    const router = useRouter();

    useEffect(() => {
        requestPermission();
    }, []);

    const takePicture = async () => {
        if (!cameraRef.current) {
            Alert.alert(
                isHindi ? "त्रुटि" : "Error",
                isHindi ? "कैमरा तैयार नहीं है" : "Camera not ready"
            );
            return;
        }

        setLoading(true);
        try {
            const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
            setCapturedImage(photo.uri);
            await AsyncStorage.setItem('profileImage', photo.uri);
        } catch (error) {
            console.error('Camera error:', error);
            Alert.alert(
                isHindi ? "त्रुटि" : "Error",
                isHindi ? "फोटो लेने में समस्या हुई" : "Problem taking photo"
            );
        } finally {
            setLoading(false);
        }
    };

    const retakePicture = () => {
        setCapturedImage(null);
    };

    const handleComplete = async () => {
        try {
            await AsyncStorage.setItem('onboardingComplete', 'true');
            // Navigate immediately without alert
            router.replace('/(tabs)');
        } catch (error) {
            console.error('Error completing onboarding:', error);
            router.replace('/(tabs)');
        }
    };

    const handleSkip = async () => {
        try {
            await AsyncStorage.setItem('onboardingComplete', 'true');
            router.replace('/(tabs)');
        } catch (error) {
            console.error('Error skipping onboarding:', error);
            router.replace('/(tabs)');
        }
    };

    if (!permission?.granted) {
        return (
            <View style={styles.container}>
                <TouchableOpacity style={styles.langToggle} onPress={() => setIsHindi(!isHindi)}>
                    <FontAwesome name="language" size={20} color="#006400" />
                    <Text style={styles.langToggleText}>{isHindi ? 'EN' : 'हिं'}</Text>
                </TouchableOpacity>
                <View style={styles.content}>
                    <Text style={styles.title}>📷 {isHindi ? 'कैमरा एक्सेस' : 'Camera Access'}</Text>
                    <Text style={styles.subtitle}>{isHindi ? 'कृपया कैमरा अनुमति दें' : 'Please allow camera permission'}</Text>
                    <TouchableOpacity style={styles.button} onPress={requestPermission}>
                        <Text style={styles.buttonText}>{isHindi ? 'अनुमति दें' : 'Allow Permission'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleSkip}>
                        <Text style={styles.skipText}>{isHindi ? 'अभी छोड़ें' : 'Skip for now'}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (capturedImage) {
        return (
            <View style={styles.container}>
                <TouchableOpacity style={styles.langToggle} onPress={() => setIsHindi(!isHindi)}>
                    <FontAwesome name="language" size={20} color="#006400" />
                    <Text style={styles.langToggleText}>{isHindi ? 'EN' : 'हिं'}</Text>
                </TouchableOpacity>
                <Image source={{ uri: capturedImage }} style={styles.preview} />
                <View style={styles.overlay}>
                    <Text style={styles.title}>{isHindi ? 'फोटो ली गई! ✓' : 'Photo Taken! ✓'}</Text>
                    <View style={styles.buttonContainer}>
                        <TouchableOpacity style={styles.button} onPress={retakePicture}>
                            <Text style={styles.buttonText}>{isHindi ? 'फिर से लें' : 'Retake'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={handleComplete}>
                            <Text style={styles.buttonText}>{isHindi ? 'पूर्ण करें' : 'Complete'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back">
                <TouchableOpacity style={styles.langToggle} onPress={() => setIsHindi(!isHindi)}>
                    <FontAwesome name="language" size={20} color="#006400" />
                    <Text style={styles.langToggleText}>{isHindi ? 'EN' : 'हिं'}</Text>
                </TouchableOpacity>
                <View style={styles.cameraOverlay}>
                    <Text style={styles.title}>📄 {isHindi ? 'दस्तावेज़ स्कैन करें' : 'Scan Document'}</Text>
                    <Text style={styles.subtitle}>{isHindi ? 'मिट्टी रिपोर्ट या दस्तावेज़ स्कैन करें' : 'Scan soil report or any document'}</Text>

                    <View style={styles.frameContainer}>
                        <View style={styles.scanFrame}>
                            <View style={styles.cornerTopLeft} />
                            <View style={styles.cornerTopRight} />
                            <View style={styles.cornerBottomLeft} />
                            <View style={styles.cornerBottomRight} />
                        </View>
                    </View>

                    <View style={styles.controls}>
                        <TouchableOpacity 
                            style={styles.captureButton} 
                            onPress={takePicture}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#006400" />
                            ) : (
                                <View style={styles.captureButtonInner} />
                            )}
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                        <Text style={styles.skipButtonText}>{isHindi ? 'छोड़ें और पूर्ण करें →' : 'Skip & Complete →'}</Text>
                    </TouchableOpacity>

                    <View style={styles.progressContainer}>
                        <View style={styles.progressDot} />
                        <View style={styles.progressDot} />
                        <View style={styles.progressDot} />
                        <View style={[styles.progressDot, styles.progressDotActive]} />
                    </View>
                </View>
            </CameraView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    langToggle: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: 'white',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#006400',
        zIndex: 10,
        gap: 5,
    },
    langToggleText: {
        color: '#006400',
        fontSize: 14,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
        backgroundColor: '#f5f5f5',
    },
    camera: {
        flex: 1,
    },
    cameraOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'space-between',
        paddingVertical: 60,
    },
    frameContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanFrame: {
        width: '85%',
        height: '60%',
        borderWidth: 4,
        borderColor: '#00ff00',
        borderRadius: 20,
        position: 'relative',
    },
    cornerTopLeft: {
        position: 'absolute',
        top: -10,
        left: -10,
        width: 60,
        height: 60,
        borderTopWidth: 8,
        borderLeftWidth: 8,
        borderColor: '#00ff00',
        borderTopLeftRadius: 20,
    },
    cornerTopRight: {
        position: 'absolute',
        top: -10,
        right: -10,
        width: 60,
        height: 60,
        borderTopWidth: 8,
        borderRightWidth: 8,
        borderColor: '#00ff00',
        borderTopRightRadius: 20,
    },
    cornerBottomLeft: {
        position: 'absolute',
        bottom: -10,
        left: -10,
        width: 60,
        height: 60,
        borderBottomWidth: 8,
        borderLeftWidth: 8,
        borderColor: '#00ff00',
        borderBottomLeftRadius: 20,
    },
    cornerBottomRight: {
        position: 'absolute',
        bottom: -10,
        right: -10,
        width: 60,
        height: 60,
        borderBottomWidth: 8,
        borderRightWidth: 8,
        borderColor: '#00ff00',
        borderBottomRightRadius: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: 'white',
        textAlign: 'center',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10,
    },
    subtitle: {
        fontSize: 18,
        color: '#a0ff80',
        textAlign: 'center',
        marginTop: 10,
    },
    controls: {
        alignItems: 'center',
        paddingBottom: 30,
    },
    captureButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: '#006400',
    },
    captureButtonInner: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#006400',
    },
    skipButton: {
        alignSelf: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
    },
    skipButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        textDecorationLine: 'underline',
    },
    skipText: {
        color: '#999',
        fontSize: 16,
        marginTop: 20,
        textDecorationLine: 'underline',
    },
    preview: {
        flex: 1,
        width: '100%',
    },
    overlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255,255,255,0.95)',
        padding: 30,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        alignItems: 'center',
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: 15,
        marginTop: 20,
    },
    button: {
        backgroundColor: '#666',
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 25,
        minWidth: 120,
        alignItems: 'center',
    },
    primaryButton: {
        backgroundColor: '#006400',
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    progressContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
        marginTop: 20,
    },
    progressDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: 'rgba(255,255,255,0.5)',
    },
    progressDotActive: {
        backgroundColor: '#00ff00',
    },
});

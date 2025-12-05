import React, { useState, useEffect } from 'react';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { theme } from '@/constants/Colors';
import { Language } from './LanguageToggle';

interface NarratorProps {
  text: string;
  language: Language;
  style?: object;
  size?: 'small' | 'medium' | 'large';
  label?: boolean;
  darkMode?: boolean;
}

// Language codes for expo-speech
const getVoiceLanguage = (lang: Language): string => {
  switch (lang) {
    case 'hi': return 'hi-IN';
    case 'kn': return 'kn-IN';
    default: return 'en-IN';
  }
};

// Get narrator label
const getNarratorLabel = (lang: Language): string => {
  switch (lang) {
    case 'hi': return 'सुनें';
    case 'kn': return 'ಕೇಳಿ';
    default: return 'Listen';
  }
};

export default function Narrator({ 
  text, 
  language, 
  style,
  size = 'medium',
  label = true,
  darkMode = false,
}: NarratorProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const colors = darkMode ? theme.dark : theme.light;

  // Stop speaking when component unmounts or text changes
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const handleSpeak = async () => {
    try {
      // If already speaking, stop
      const speaking = await Speech.isSpeakingAsync();
      if (speaking) {
        await Speech.stop();
        setIsSpeaking(false);
        return;
      }

      setIsSpeaking(true);
      
      await Speech.speak(text, {
        language: getVoiceLanguage(language),
        pitch: 1.0,
        rate: 0.9,
        onDone: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
    } catch (error) {
      console.error('Speech error:', error);
      setIsSpeaking(false);
    }
  };

  const sizeStyles = {
    small: { padding: 8, iconSize: 14, fontSize: 12 },
    medium: { padding: 12, iconSize: 18, fontSize: 14 },
    large: { padding: 16, iconSize: 24, fontSize: 16 },
  };

  const currentSize = sizeStyles[size];

  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        { 
          backgroundColor: isSpeaking ? colors.primary : (darkMode ? 'rgba(255,255,255,0.1)' : 'white'),
          borderColor: colors.primary,
          paddingHorizontal: currentSize.padding,
          paddingVertical: currentSize.padding * 0.75,
        },
        style
      ]} 
      onPress={handleSpeak}
      activeOpacity={0.7}
    >
      {isSpeaking ? (
        <ActivityIndicator size="small" color={darkMode ? colors.primary : 'white'} />
      ) : (
        <FontAwesome 
          name="volume-up" 
          size={currentSize.iconSize} 
          color={isSpeaking ? 'white' : colors.primary} 
        />
      )}
      {label && (
        <Text style={[
          styles.text, 
          { 
            color: isSpeaking ? 'white' : colors.primary,
            fontSize: currentSize.fontSize,
          }
        ]}>
          {isSpeaking 
            ? (language === 'hi' ? 'रोकें' : language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : 'Stop')
            : getNarratorLabel(language)
          }
        </Text>
      )}
    </TouchableOpacity>
  );
}

// Standalone function to speak text (for use outside component)
export const speakText = async (
  text: string, 
  language: Language,
  onStart?: () => void,
  onDone?: () => void,
) => {
  try {
    const speaking = await Speech.isSpeakingAsync();
    if (speaking) {
      await Speech.stop();
    }
    
    onStart?.();
    
    await Speech.speak(text, {
      language: getVoiceLanguage(language),
      pitch: 1.0,
      rate: 0.9,
      onDone: () => onDone?.(),
      onError: () => onDone?.(),
    });
  } catch (error) {
    console.error('Speech error:', error);
    onDone?.();
  }
};

// Stop any ongoing speech
export const stopSpeaking = async () => {
  try {
    await Speech.stop();
  } catch (error) {
    console.error('Stop speech error:', error);
  }
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    borderWidth: 1.5,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  text: {
    fontWeight: '600',
  },
});

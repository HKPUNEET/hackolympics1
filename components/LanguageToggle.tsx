import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { theme } from '@/constants/Colors';

export type Language = 'en' | 'hi' | 'kn';

interface LanguageToggleProps {
  language: Language;
  onToggle: () => void;
  style?: object;
  darkMode?: boolean;
}

export const getLanguageLabel = (lang: Language): string => {
  switch (lang) {
    case 'en': return 'EN';
    case 'hi': return 'हिं';
    case 'kn': return 'ಕನ್';
  }
};

export const cycleLanguage = (current: Language): Language => {
  switch (current) {
    case 'en': return 'hi';
    case 'hi': return 'kn';
    case 'kn': return 'en';
  }
};

// Helper function for trilingual text
export const getText = (
  language: Language,
  en: string,
  hi: string,
  kn: string
): string => {
  switch (language) {
    case 'hi': return hi;
    case 'kn': return kn;
    default: return en;
  }
};

export default function LanguageToggle({ 
  language, 
  onToggle, 
  style,
  darkMode = false 
}: LanguageToggleProps) {
  const colors = darkMode ? theme.dark : theme.light;
  
  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        { 
          backgroundColor: darkMode ? 'rgba(255,255,255,0.1)' : 'white',
          borderColor: colors.primary,
        },
        style
      ]} 
      onPress={onToggle}
      activeOpacity={0.7}
    >
      <FontAwesome name="language" size={16} color={colors.primary} />
      <Text style={[styles.text, { color: colors.primary }]}>
        {getLanguageLabel(language)}
      </Text>
      <View style={[styles.indicator, { backgroundColor: colors.primary }]}>
        <FontAwesome name="refresh" size={10} color="white" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  text: {
    fontSize: 14,
    fontWeight: '700',
  },
  indicator: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

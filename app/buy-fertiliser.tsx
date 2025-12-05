import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, Text, TouchableOpacity, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import LanguageToggle from '../components/LanguageToggle';
import Narrator from '../components/Narrator';
import { theme as AppTheme } from '../constants/Colors';

export default function BuyFertiliserScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? AppTheme.dark : AppTheme.light;
  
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
    'Buy Fertiliser. This feature is coming soon. You will be able to purchase fertilizers directly from the app.',
    'उर्वरक खरीदें। यह सुविधा जल्द आ रही है। आप ऐप से सीधे उर्वरक खरीद सकेंगे।',
    'ಗೊಬ್ಬರ ಖರೀದಿಸಿ. ಈ ವೈಶಿಷ್ಟ್ಯ ಶೀಘ್ರದಲ್ಲೇ ಬರಲಿದೆ. ನೀವು ಆ್ಯಪ್‌ನಿಂದ ನೇರವಾಗಿ ಗೊಬ್ಬರಗಳನ್ನು ಖರೀದಿಸಬಹುದು.'
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="arrow-left" size={24} color={colors.headerText} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.headerText }]}>
          {t('Buy Fertiliser', 'उर्वरक खरीदें', 'ಗೊಬ್ಬರ ಖರೀದಿಸಿ')}
        </Text>
        <View style={styles.headerActions}>
          <Narrator text={narratorText} language={language} size="small" label={false} />
          <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
        </View>
      </View>

      <View style={styles.content}>
        <View style={[styles.comingSoon, { backgroundColor: colors.card }]}>
          <FontAwesome name="shopping-cart" size={80} color="#ff8c00" />
          <Text style={[styles.comingSoonText, { color: '#ff8c00' }]}>
            {t('Coming Soon...', 'जल्द आ रहा है...', 'ಶೀಘ್ರದಲ್ಲೇ ಬರಲಿದೆ...')}
          </Text>
          <Text style={[styles.comingSoonSubtext, { color: colors.textSecondary }]}>
            {t('We are working on this feature', 'हम इस सुविधा पर काम कर रहे हैं', 'ನಾವು ಈ ವೈಶಿಷ್ಟ್ಯದಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತಿದ್ದೇವೆ')}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    flex: 1,
    marginLeft: 15,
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
    flex: 1,
    padding: 20,
  },
  comingSoon: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
    borderRadius: 20,
  },
  comingSoonText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 20,
  },
  comingSoonSubtext: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
});

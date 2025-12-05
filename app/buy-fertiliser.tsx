import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, Text, TouchableOpacity, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
          {t('Buy Fertiliser', 'उर्वरक खरीदें', 'ಗೊಬ್ಬರ ಖರೀದಿಸಿ')}
        </Text>
        <Text style={styles.headerSubtitle}>
          {t('Order fertilizers online', 'ऑनलाइन उर्वरक ऑर्डर करें', 'ಆನ್‌ಲೈನ್ ಗೊಬ್ಬರ ಆರ್ಡರ್ ಮಾಡಿ')}
        </Text>
        <View style={styles.headerBadge}>
          <FontAwesome name="truck" size={12} color="#FFD700" />
          <Text style={styles.headerBadgeText}>{t('Free Delivery', 'मुफ्त डिलीवरी', 'ಉಚಿತ ಡೆಲಿವರಿ')}</Text>
        </View>
      </LinearGradient>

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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    marginBottom: 12,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    alignSelf: 'flex-start',
    gap: 6,
  },
  headerBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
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

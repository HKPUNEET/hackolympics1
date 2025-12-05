import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  View, 
  Text, 
  useColorScheme,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LanguageToggle, { Language, cycleLanguage, getText } from '@/components/LanguageToggle';
import Narrator from '@/components/Narrator';
import { theme } from '@/constants/Colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function HomeScreen() {
  const [language, setLanguage] = useState<Language>('en');
  const [userName, setUserName] = useState('');
  const [greeting, setGreeting] = useState('');
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = theme[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    loadUserData();
    updateGreeting();
  }, []);

  const loadUserData = async () => {
    try {
      const name = await AsyncStorage.getItem('userName');
      setUserName(name || 'Farmer');
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const updateGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  };

  const t = (en: string, hi: string, kn: string) => getText(language, en, hi, kn);

  const narratorText = t(
    `Hello ${userName}! Welcome to Krishi Mitr, your AI-powered farming assistant.`,
    `नमस्ते ${userName}! कृषि मित्र में आपका स्वागत है।`,
    `ನಮಸ್ಕಾರ ${userName}! ಕೃಷಿ ಮಿತ್ರಗೆ ಸ್ವಾಗತ.`
  );

  const quickActions = [
    { title: t('Scan Field', 'खेत स्कैन', 'ಹೊಲ ಸ್ಕ್ಯಾನ್'), icon: 'globe', gradient: ['#667eea', '#764ba2'], route: '/satellite-scanner' },
    { title: t('Irrigation', 'सिंचाई', 'ನೀರಾವರಿ'), icon: 'tint', gradient: ['#11998e', '#38ef7d'], route: '/irrigation' },
    { title: t('Fertilizer', 'उर्वरक', 'ಗೊಬ್ಬರ'), icon: 'leaf', gradient: ['#f093fb', '#f5576c'], route: '/fertiliser' },
    { title: t('Pest Map', 'कीट मैप', 'ಕೀಟ ನಕ್ಷೆ'), icon: 'bug', gradient: ['#fa709a', '#fee140'], route: '/pest-heatmap' },
  ];

  const featureCards = [
    {
      title: t('🛰️ Satellite Crop Analysis', '🛰️ सैटेलाइट फसल विश्लेषण', '🛰️ ಉಪಗ್ರಹ ಬೆಳೆ ವಿಶ್ಲೇಷಣೆ'),
      description: t('AI-powered NDVI analysis to detect nutrient deficiencies', 'AI-संचालित NDVI विश्लेषण', 'AI-ಚಾಲಿತ NDVI ವಿಶ್ಲೇಷಣೆ'),
      icon: 'globe', color: '#6366f1', badge: 'AI Powered', route: '/satellite-scanner',
    },
    {
      title: t('💧 Smart Irrigation', '💧 स्मार्ट सिंचाई', '💧 ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ'),
      description: t('Real-time soil moisture & weather-based scheduling', 'वास्तविक समय मिट्टी की नमी', 'ನೈಜ-ಸಮಯದ ಮಣ್ಣಿನ ತೇವಾಂಶ'),
      icon: 'tint', color: '#0ea5e9', badge: 'Live Data', route: '/irrigation',
    },
    {
      title: t('🌿 Fertilizer Advisor', '🌿 उर्वरक सलाहकार', '🌿 ಗೊಬ್ಬರ ಸಲಹೆಗಾರ'),
      description: t('Personalized fertilizer recommendations', 'व्यक्तिगत उर्वरक अनुशंसाएं', 'ವೈಯಕ್ತಿಕ ಗೊಬ್ಬರ ಶಿಫಾರಸುಗಳು'),
      icon: 'leaf', color: '#22c55e', badge: 'ML Model', route: '/fertiliser',
    },
    {
      title: t('🐛 Pest Risk Heatmap', '🐛 कीट जोखिम हीटमैप', '🐛 ಕೀಟ ಅಪಾಯ ಹೀಟ್‌ಮ್ಯಾಪ್'),
      description: t('Weather-modulated pest outbreak predictions', 'मौसम-आधारित कीट भविष्यवाणियां', 'ಹವಾಮಾನ-ಆಧಾರಿತ ಕೀಟ ಮುನ್ಸೂಚನೆ'),
      icon: 'bug', color: '#ef4444', badge: 'Weather API', route: '/pest-heatmap',
    },
    {
      title: t('🗺️ NDVI Satellite Map', '🗺️ NDVI उपग्रह मानचित्र', '🗺️ NDVI ಉಪಗ್ರಹ ನಕ್ಷೆ'),
      description: t('Real ISRO Bhuvan NDVI layer for crop health', 'असली ISRO भुवन NDVI परत', 'ನಿಜವಾದ ISRO ಭುವನ್ NDVI ಪದರ'),
      icon: 'map', color: '#8b5cf6', badge: 'ISRO Bhuvan', route: '/(tabs)/maps',
    },
    {
      title: t('🛒 Farm Supplies Store', '🛒 कृषि स्टोर', '🛒 ಕೃಷಿ ಅಂಗಡಿ'),
      description: t('Buy quality fertilizers at best prices', 'गुणवत्तापूर्ण उर्वरक खरीदें', 'ಗುಣಮಟ್ಟದ ಗೊಬ್ಬರಗಳನ್ನು ಖರೀದಿಸಿ'),
      icon: 'shopping-cart', color: '#f59e0b', badge: 'Shop', route: '/buy-fertiliser',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#0f172a' : '#f8fafc' }]}>
      <StatusBar barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Header */}
        <LinearGradient
          colors={isDark ? ['#1e3a5f', '#0f172a'] : ['#059669', '#047857']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroSection}
        >
          <View style={styles.heroHeader}>
            <View style={styles.heroLeft}>
              <Text style={styles.heroGreeting}>
                {t(greeting, greeting === 'Good Morning' ? 'सुप्रभात' : greeting === 'Good Afternoon' ? 'नमस्कार' : 'शुभ संध्या', 
                   greeting === 'Good Morning' ? 'ಶುಭೋದಯ' : greeting === 'Good Afternoon' ? 'ಶುಭ ಮಧ್ಯಾಹ್ನ' : 'ಶುಭ ಸಂಜೆ')} 👋
              </Text>
              <Text style={styles.heroName}>{userName}</Text>
              <Text style={styles.heroSubtitle}>{t('Welcome to Krishi Mitr', 'कृषि मित्र में स्वागत', 'ಕೃಷಿ ಮಿತ್ರಗೆ ಸ್ವಾಗತ')}</Text>
            </View>
            <View style={styles.heroActions}>
              <Narrator text={narratorText} language={language} size="small" label={false} />
              <LanguageToggle language={language} onToggle={() => setLanguage(cycleLanguage(language))} />
            </View>
          </View>
        </LinearGradient>

        {/* Quick Actions Grid */}
        <View style={styles.quickActionsSection}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#f1f5f9' : '#1e293b' }]}>
            {t('Quick Actions', 'त्वरित कार्रवाई', 'ತ್ವರಿತ ಕ್ರಿಯೆಗಳು')}
          </Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity key={index} style={styles.quickActionCard} onPress={() => router.push(action.route as any)} activeOpacity={0.8}>
                <LinearGradient colors={action.gradient as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.quickActionGradient}>
                  <FontAwesome name={action.icon as any} size={28} color="white" />
                  <Text style={styles.quickActionText}>{action.title}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Feature Cards */}
        <View style={styles.featuresSection}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#f1f5f9' : '#1e293b' }]}>
            {t('Explore Features', 'सुविधाएं देखें', 'ವೈಶಿಷ್ಟ್ಯಗಳನ್ನು ಅನ್ವೇಷಿಸಿ')}
          </Text>
          {featureCards.map((card, index) => (
            <TouchableOpacity key={index} style={[styles.featureCard, { backgroundColor: isDark ? '#1e293b' : '#ffffff' }]} onPress={() => router.push(card.route as any)} activeOpacity={0.7}>
              <View style={[styles.featureIconContainer, { backgroundColor: card.color + '15' }]}>
                <FontAwesome name={card.icon as any} size={28} color={card.color} />
              </View>
              <View style={styles.featureContent}>
                <View style={styles.featureTitleRow}>
                  <Text style={[styles.featureTitle, { color: isDark ? '#f1f5f9' : '#1e293b' }]}>{card.title}</Text>
                  <View style={[styles.featureBadge, { backgroundColor: card.color + '20' }]}>
                    <Text style={[styles.featureBadgeText, { color: card.color }]}>{card.badge}</Text>
                  </View>
                </View>
                <Text style={[styles.featureDescription, { color: isDark ? '#94a3b8' : '#64748b' }]}>{card.description}</Text>
              </View>
              <FontAwesome name="chevron-right" size={16} color={isDark ? '#475569' : '#cbd5e1'} />
            </TouchableOpacity>
          ))}
        </View>

        {/* AI Tip Card */}
        <View style={[styles.tipCard, { backgroundColor: isDark ? '#1e3a5f' : '#eff6ff' }]}>
          <View style={styles.tipHeader}>
            <View style={styles.tipIconContainer}>
              <FontAwesome name="lightbulb-o" size={20} color="#f59e0b" />
            </View>
            <Text style={[styles.tipTitle, { color: isDark ? '#fbbf24' : '#b45309' }]}>
              {t("Today's AI Insight", 'आज की AI सलाह', 'ಇಂದಿನ AI ಒಳನೋಟ')}
            </Text>
          </View>
          <Text style={[styles.tipText, { color: isDark ? '#e0f2fe' : '#1e40af' }]}>
            {t('Early morning irrigation (6-8 AM) reduces water evaporation by 40% while maximizing nutrient absorption.', 
               'सुबह जल्दी सिंचाई (6-8 बजे) से 40% तक पानी की बचत होती है।',
               'ಬೆಳಿಗ್ಗೆ ನೀರಾವರಿ (6-8 AM) 40% ನೀರು ಉಳಿಸುತ್ತದೆ.')}
          </Text>
        </View>

        {/* Powered By */}
        <View style={styles.poweredBySection}>
          <Text style={[styles.poweredByText, { color: isDark ? '#64748b' : '#94a3b8' }]}>{t('Powered by', 'द्वारा संचालित', 'ಇದರಿಂದ')}</Text>
          <View style={styles.poweredByLogos}>
            <View style={[styles.poweredByBadge, { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' }]}>
              <Text style={[styles.poweredByBadgeText, { color: isDark ? '#94a3b8' : '#64748b' }]}>🛰️ ISRO Bhuvan</Text>
            </View>
            <View style={[styles.poweredByBadge, { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' }]}>
              <Text style={[styles.poweredByBadgeText, { color: isDark ? '#94a3b8' : '#64748b' }]}>☁️ Open-Meteo</Text>
            </View>
            <View style={[styles.poweredByBadge, { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' }]}>
              <Text style={[styles.poweredByBadgeText, { color: isDark ? '#94a3b8' : '#64748b' }]}>🤖 TensorFlow</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  heroSection: { paddingTop: 60, paddingBottom: 25, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLeft: { flex: 1 },
  heroActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  heroGreeting: { fontSize: 16, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
  heroName: { fontSize: 32, fontWeight: 'bold', color: 'white', marginTop: 4 },
  heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  quickActionsSection: { paddingHorizontal: 20, paddingTop: 25 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  quickActionCard: { width: (SCREEN_WIDTH - 52) / 2, height: 100, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 5 },
  quickActionGradient: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  quickActionText: { color: 'white', fontSize: 14, fontWeight: '700' },
  featuresSection: { paddingHorizontal: 20, paddingTop: 30 },
  featureCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 20, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  featureIconContainer: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  featureContent: { flex: 1 },
  featureTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' },
  featureTitle: { fontSize: 15, fontWeight: '700' },
  featureBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  featureBadgeText: { fontSize: 9, fontWeight: '700' },
  featureDescription: { fontSize: 13, lineHeight: 18 },
  tipCard: { marginHorizontal: 20, marginTop: 25, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(59, 130, 246, 0.2)' },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  tipIconContainer: { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(245, 158, 11, 0.15)', justifyContent: 'center', alignItems: 'center' },
  tipTitle: { fontSize: 15, fontWeight: '700' },
  tipText: { fontSize: 14, lineHeight: 21 },
  poweredBySection: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 20 },
  poweredByText: { fontSize: 12, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  poweredByLogos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  poweredByBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  poweredByBadgeText: { fontSize: 12, fontWeight: '500' },
});

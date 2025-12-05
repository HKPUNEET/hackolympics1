import React, { useState, useEffect } from 'react';
import { StyleSheet, ScrollView, TouchableOpacity, View, Text, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import LanguageToggle, { Language, cycleLanguage, getText } from '@/components/LanguageToggle';
import Narrator from '@/components/Narrator';
import { theme } from '@/constants/Colors';

export default function HomeScreen() {
  const [language, setLanguage] = useState<Language>('en');
  const [userName, setUserName] = useState('');
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = theme[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    loadUserName();
  }, []);

  const loadUserName = async () => {
    try {
      const name = await AsyncStorage.getItem('userName');
      setUserName(name || 'Farmer');
    } catch (error) {
      console.error('Error loading user name:', error);
    }
  };

  const t = (en: string, hi: string, kn: string) => getText(language, en, hi, kn);

  // Narrator text for home screen
  const narratorText = t(
    `Hello ${userName}! Welcome to Khet Ka Doctor. This is your smart farming assistant. You can scan your field from space, manage irrigation, get fertiliser recommendations, or buy farm supplies. Tap any option to get started.`,
    `नमस्ते ${userName}! खेत के डॉक्टर में आपका स्वागत है। यह आपका स्मार्ट कृषि सहायक है। आप अंतरिक्ष से अपना खेत स्कैन कर सकते हैं, सिंचाई प्रबंधन कर सकते हैं, उर्वरक सिफारिश प्राप्त कर सकते हैं, या कृषि सामान खरीद सकते हैं।`,
    `ನಮಸ್ಕಾರ ${userName}! ಖೇತ್ ಕಾ ಡಾಕ್ಟರ್‌ಗೆ ಸ್ವಾಗತ. ಇದು ನಿಮ್ಮ ಸ್ಮಾರ್ಟ್ ಕೃಷಿ ಸಹಾಯಕ. ನೀವು ಬಾಹ್ಯಾಕಾಶದಿಂದ ನಿಮ್ಮ ಹೊಲವನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಬಹುದು, ನೀರಾವರಿ ನಿರ್ವಹಿಸಬಹುದು, ಗೊಬ್ಬರ ಶಿಫಾರಸು ಪಡೆಯಬಹುದು ಅಥವಾ ಕೃಷಿ ಸಾಮಗ್ರಿಗಳನ್ನು ಖರೀದಿಸಬಹುದು.`
  );

  const navigationCards = [
    {
      title: t('🛰️ Scan My Field from Space', '🛰️ अंतरिक्ष से खेत स्कैन करें', '🛰️ ಬಾಹ್ಯಾಕಾಶದಿಂದ ಹೊಲ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'),
      description: t(
        'Detect zinc & iron deficiency using satellite NDVI analysis',
        'सैटेलाइट NDVI विश्लेषण से जिंक और आयरन की कमी का पता लगाएं',
        'ಉಪಗ್ರಹ NDVI ವಿಶ್ಲೇಷಣೆಯಿಂದ ಸತು ಮತ್ತು ಕಬ್ಬಿಣದ ಕೊರತೆಯನ್ನು ಪತ್ತೆ ಮಾಡಿ'
      ),
      icon: 'globe',
      color: theme.palette.accentPurple,
      route: '/satellite-scanner',
    },
    {
      title: t('Irrigation Management', 'सिंचाई प्रबंधन', 'ನೀರಾವರಿ ನಿರ್ವಹಣೆ'),
      description: t(
        'Optimize water usage and plan irrigation schedules',
        'पानी के उपयोग को अनुकूलित करें और सिंचाई कार्यक्रम की योजना बनाएं',
        'ನೀರಿನ ಬಳಕೆಯನ್ನು ಅತ್ಯುತ್ತಮಗೊಳಿಸಿ ಮತ್ತು ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿಗಳನ್ನು ಯೋಜಿಸಿ'
      ),
      icon: 'tint',
      color: theme.palette.accentBlue,
      route: '/irrigation',
    },
    {
      title: t('Fertiliser Recommendation', 'उर्वरक सिफारिश', 'ಗೊಬ್ಬರ ಶಿಫಾರಸು'),
      description: t(
        'Get the right fertiliser suggestions for your crops',
        'अपनी फसलों के लिए सही उर्वरक सुझाव प्राप्त करें',
        'ನಿಮ್ಮ ಬೆಳೆಗಳಿಗೆ ಸರಿಯಾದ ಗೊಬ್ಬರ ಸಲಹೆಗಳನ್ನು ಪಡೆಯಿರಿ'
      ),
      icon: 'leaf',
      color: theme.palette.success,
      route: '/fertiliser',
    },
    {
      title: t('Buy Fertiliser', 'उर्वरक खरीदें', 'ಗೊಬ್ಬರ ಖರೀದಿಸಿ'),
      description: t(
        'Purchase required fertilisers and farm supplies online',
        'आवश्यक उर्वरक और कृषि आपूर्ति ऑनलाइन खरीदें',
        'ಅಗತ್ಯವಿರುವ ಗೊಬ್ಬರಗಳು ಮತ್ತು ಕೃಷಿ ಸರಬರಾಜುಗಳನ್ನು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಖರೀದಿಸಿ'
      ),
      icon: 'shopping-cart',
      color: theme.palette.accentOrange,
      route: '/buy-fertiliser',
    },
    {
      title: t('🐛 Pest Risk Map', '🐛 कीट जोखिम मानचित्र', '🐛 ಕೀಟ ಅಪಾಯ ನಕ್ಷೆ'),
      description: t(
        'View pest outbreak hotspots and risk levels in your region',
        'अपने क्षेत्र में कीट प्रकोप हॉटस्पॉट और जोखिम स्तर देखें',
        'ನಿಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ ಕೀಟ ಹರಡುವಿಕೆ ಹಾಟ್‌ಸ್ಪಾಟ್‌ಗಳು ಮತ್ತು ಅಪಾಯದ ಮಟ್ಟಗಳನ್ನು ವೀಕ್ಷಿಸಿ'
      ),
      icon: 'bug',
      color: theme.palette.error,
      route: '/pest-heatmap',
    },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header Section */}
      <View style={[styles.header, { backgroundColor: colors.headerBackground }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={[styles.greeting, { color: colors.headerText }]}>
              {t('Hello', 'नमस्ते', 'ನಮಸ್ಕಾರ')}, {userName}! 👋
            </Text>
            <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.9)' }]}>
              {t('Welcome to Khet Ka Doctor', 'खेत के डॉक्टर में आपका स्वागत है', 'ಖೇತ್ ಕಾ ಡಾಕ್ಟರ್‌ಗೆ ಸ್ವಾಗತ')}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Narrator text={narratorText} language={language} size="small" label={false} />
            <LanguageToggle 
              language={language} 
              onToggle={() => setLanguage(cycleLanguage(language))}
            />
          </View>
        </View>
      </View>

      {/* Overview Card */}
      <View style={[styles.overviewCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.overviewTitle, { color: colors.primary }]}>
          {t('🌾 Smart Solutions for Your Farm', '🌾 आपके खेत के लिए स्मार्ट समाधान', '🌾 ನಿಮ್ಮ ಫಾರ್ಮ್‌ಗಾಗಿ ಸ್ಮಾರ್ಟ್ ಪರಿಹಾರಗಳು')}
        </Text>
        <Text style={[styles.overviewText, { color: colors.textSecondary }]}>
          {t(
            'Increase your crop yield, optimize resources, and make better decisions with data-driven farming.',
            'अपनी फसल की उपज बढ़ाएं, संसाधनों को अनुकूलित करें, और डेटा-संचालित कृषि के साथ बेहतर निर्णय लें।',
            'ನಿಮ್ಮ ಬೆಳೆ ಇಳುವರಿಯನ್ನು ಹೆಚ್ಚಿಸಿ, ಸಂಪನ್ಮೂಲಗಳನ್ನು ಅತ್ಯುತ್ತಮಗೊಳಿಸಿ ಮತ್ತು ಡೇಟಾ-ಚಾಲಿತ ಕೃಷಿಯೊಂದಿಗೆ ಉತ್ತಮ ನಿರ್ಧಾರಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಿ.'
          )}
        </Text>
      </View>

      {/* Feature Cards Section */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('Features', 'विशेषताएं', 'ವೈಶಿಷ್ಟ್ಯಗಳು')}
        </Text>
      </View>

      <View style={styles.cardsContainer}>
        {navigationCards.map((card, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.card, { backgroundColor: colors.card, borderLeftColor: card.color }]}
            onPress={() => router.push(card.route as any)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: card.color + '20' }]}>
              <FontAwesome name={card.icon as any} size={32} color={card.color} />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{card.title}</Text>
              <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>{card.description}</Text>
            </View>
            <FontAwesome name="chevron-right" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Stats or Tips Section */}
      <View style={styles.tipsSection}>
        <Text style={styles.tipsTitle}>
          💡 {t("Today's Tip", 'आज की युक्ति', 'ಇಂದಿನ ಸಲಹೆ')}
        </Text>
        <Text style={styles.tipsText}>
          {t(
            'Watering early in the morning saves water as evaporation is minimal.',
            'सुबह जल्दी सिंचाई करने से पानी की बचत होती है क्योंकि वाष्पीकरण कम होता है।',
            'ಬೆಳಿಗ್ಗೆ ಬೇಗ ನೀರುಣಿಸುವುದರಿಂದ ಆವಿಯಾಗುವಿಕೆ ಕಡಿಮೆಯಾಗುವುದರಿಂದ ನೀರು ಉಳಿತಾಯವಾಗುತ್ತದೆ.'
          )}
        </Text>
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
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
  },
  overviewCard: {
    margin: 20,
    marginTop: -20,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  overviewTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  overviewText: {
    fontSize: 15,
    lineHeight: 22,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginTop: 10,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  cardsContainer: {
    paddingHorizontal: 20,
    gap: 15,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderLeftWidth: 5,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  tipsSection: {
    backgroundColor: '#fff3cd',
    margin: 20,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 10,
  },
  tipsText: {
    fontSize: 15,
    color: '#856404',
    lineHeight: 22,
  },
});

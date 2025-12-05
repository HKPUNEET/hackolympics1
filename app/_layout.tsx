import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useColorScheme } from '@/components/useColorScheme';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    checkOnboardingStatus();
    
    // Re-check onboarding status when app comes to foreground
    const interval = setInterval(checkOnboardingStatus, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (loaded && onboardingComplete !== null) {
      SplashScreen.hideAsync();
    }
  }, [loaded, onboardingComplete]);

  const checkOnboardingStatus = async () => {
    try {
      const completed = await AsyncStorage.getItem('onboardingComplete');
      setOnboardingComplete(completed === 'true');
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      setOnboardingComplete(false);
    }
  };

  const handleOnboardingComplete = () => {
    setOnboardingComplete(true);
  };

  if (!loaded || onboardingComplete === null) {
    return null;
  }

  return <RootLayoutNav onboardingComplete={onboardingComplete} onComplete={handleOnboardingComplete} />;
}

function RootLayoutNav({ onboardingComplete, onComplete }: { onboardingComplete: boolean; onComplete: () => void }) {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const inOnboarding = segments[0] === 'onboarding';

    if (!onboardingComplete && !inOnboarding) {
      // Redirect to onboarding if not completed
      router.replace('/onboarding/name');
    } else if (onboardingComplete && inOnboarding) {
      // Redirect to main app if onboarding is complete
      router.replace('/(tabs)');
    }
  }, [onboardingComplete, segments]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding/name" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/location" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/camera" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/farm-details" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="irrigation" options={{ headerShown: false }} />
        <Stack.Screen name="fertiliser" options={{ headerShown: false }} />
        <Stack.Screen name="buy-fertiliser" options={{ headerShown: false }} />
        <Stack.Screen name="pest-heatmap" options={{ headerShown: false }} />
        <Stack.Screen name="satellite-scanner" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}

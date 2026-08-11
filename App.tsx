import React, {useCallback, useEffect, useState} from 'react';
import {StatusBar} from 'expo-status-bar';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {PaywallModal} from './src/components/PaywallModal';
import {DailyRewardModal} from './src/components/DailyRewardModal';
import {RootNavigator} from './src/navigation/RootNavigator';
import {SplashIntro} from './src/screens/SplashIntro';
import {apiWake} from './src/api/client';
import {repairStoredCardPhotos, useAppStore} from './src/store/useAppStore';
import {colors} from './src/theme';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const finishSplash = useCallback(() => setShowSplash(false), []);
  const isLoggedIn = useAppStore(s => s.isLoggedIn);

  useEffect(() => {
    const t = setTimeout(() => {
      void repairStoredCardPhotos();
    }, 600);
    return () => clearTimeout(t);
  }, []);

  // Quietly wake Render free-tier so mid-session sync is less likely to fail
  useEffect(() => {
    void apiWake();
    const id = setInterval(() => {
      void apiWake();
    }, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <GestureHandlerRootView style={{flex: 1, backgroundColor: colors.background}}>
      <SafeAreaProvider>
        <StatusBar style={showSplash ? 'light' : 'dark'} />
        <RootNavigator />
        <PaywallModal />
        {!showSplash && isLoggedIn ? <DailyRewardModal /> : null}
        {showSplash ? <SplashIntro onFinish={finishSplash} /> : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

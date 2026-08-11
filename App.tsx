import React, {useCallback, useEffect, useState} from 'react';
import {StatusBar} from 'expo-status-bar';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {PaywallModal} from './src/components/PaywallModal';
import {RootNavigator} from './src/navigation/RootNavigator';
import {SplashIntro} from './src/screens/SplashIntro';
import {repairStoredCardPhotos} from './src/store/useAppStore';
import {colors} from './src/theme';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const finishSplash = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    const t = setTimeout(() => {
      void repairStoredCardPhotos();
    }, 600);
    return () => clearTimeout(t);
  }, []);

  return (
    <GestureHandlerRootView style={{flex: 1, backgroundColor: colors.background}}>
      <SafeAreaProvider>
        <StatusBar style={showSplash ? 'light' : 'dark'} />
        <RootNavigator />
        <PaywallModal />
        {showSplash ? <SplashIntro onFinish={finishSplash} /> : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

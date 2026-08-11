import React from 'react';
import {Platform} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {FloatingTabBar} from '../components';
import {useAppStore} from '../store/useAppStore';
import {HookScreen} from '../screens/onboarding/HookScreen';
import {MechanicScreen} from '../screens/onboarding/MechanicScreen';
import {RarityScreen} from '../screens/onboarding/RarityScreen';
import {PaywallScreen} from '../screens/onboarding/PaywallScreen';
import {LoginScreen} from '../screens/LoginScreen';
import {CameraScreen} from '../screens/CameraScreen';
import {MapScreen} from '../screens/MapScreen';
import {CollectionScreen} from '../screens/CollectionScreen';
import {UpgradeScreen} from '../screens/UpgradeScreen';
import {SettingsScreen} from '../screens/SettingsScreen';
import {ProfileScreen} from '../screens/ProfileScreen';
import {PublicProfileScreen} from '../screens/PublicProfileScreen';
import {TradeScreen} from '../screens/TradeScreen';
import {colors} from '../theme';
import type {
  MainTabParamList,
  OnboardingStackParamList,
  RootStackParamList,
} from './types';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const OnboardingStack = createNativeStackNavigator<OnboardingStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function OnboardingNavigator() {
  return (
    <OnboardingStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 420,
        // Android: full-screen back gesture steals taps from CTAs
        gestureEnabled: true,
        fullScreenGestureEnabled: Platform.OS === 'ios',
        contentStyle: {backgroundColor: colors.background},
      }}>
      <OnboardingStack.Screen name="Hook" component={HookScreen} />
      <OnboardingStack.Screen name="Mechanic" component={MechanicScreen} />
      <OnboardingStack.Screen name="Rarity" component={RarityScreen} />
      <OnboardingStack.Screen name="Paywall" component={PaywallScreen} />
    </OnboardingStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Camera"
      tabBar={props => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        tabBarStyle: {position: 'absolute'},
      }}>
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Collection" component={CollectionScreen} />
      <Tab.Screen name="Camera" component={CameraScreen} />
      <Tab.Screen name="Upgrade" component={UpgradeScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function resolveAuthKey(
  hasCompletedOnboarding: boolean,
  isLoggedIn: boolean,
): string {
  if (!hasCompletedOnboarding) {
    return 'onboarding';
  }
  if (!isLoggedIn) {
    return 'login';
  }
  return 'main';
}

export function RootNavigator() {
  const hasCompletedOnboarding = useAppStore(s => s.hasCompletedOnboarding);
  const isLoggedIn = useAppStore(s => s.isLoggedIn);
  const authKey = resolveAuthKey(hasCompletedOnboarding, isLoggedIn);

  return (
    <NavigationContainer>
      <RootStack.Navigator
        key={authKey}
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          animationDuration: 380,
        }}>
        {authKey === 'onboarding' ? (
          <RootStack.Screen
            name="Onboarding"
            component={OnboardingNavigator}
          />
        ) : authKey === 'login' ? (
          <RootStack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <RootStack.Screen name="Main" component={MainTabs} />
            <RootStack.Screen
              name="Profile"
              component={ProfileScreen}
              options={{animation: 'slide_from_right'}}
            />
            <RootStack.Screen
              name="PublicProfile"
              component={PublicProfileScreen}
              options={{animation: 'slide_from_right'}}
            />
            <RootStack.Screen
              name="Trade"
              component={TradeScreen}
              options={{animation: 'slide_from_bottom'}}
            />
          </>
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

export default RootNavigator;

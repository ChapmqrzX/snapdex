/**
 * SnapDex cloud API — always Render, never requires this PC to be on.
 * Override only for local debug: EXPO_PUBLIC_API_URL=http://...
 */
import Constants from 'expo-constants';

const fromExtra = Constants.expoConfig?.extra?.apiUrl as string | undefined;

export const API_BASE_URL =
  (typeof fromExtra === 'string' && fromExtra.trim()) ||
  process.env.EXPO_PUBLIC_API_URL ||
  'https://snapdex-api.onrender.com';

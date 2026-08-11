import React, {useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Button, GlassPanel, SoftBackground} from '../components';
import {useAppStore} from '../store/useAppStore';
import {API_BASE_URL} from '../api/config';
import {borderRadius, colors, spacing, typography} from '../theme';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const login = useAppStore(s => s.login);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const result = await login(name || 'Explorer');
      if (!result.ok) {
        Alert.alert(
          'Server offline',
          result.message ||
            `Cannot reach ${API_BASE_URL}. Start the SnapDex server and use the same Wi‑Fi.`,
        );
        return;
      }
      if (result.deniedFreeTrial && result.appliedPurchase) {
        Alert.alert(
          'SnapDex',
          `Purchased +${result.appliedPurchase.toLocaleString()} Prisms were added to this account. Free trial was skipped because it was already used.`,
        );
      } else if (result.deniedFreeTrial) {
        Alert.alert(
          'SnapDex',
          'This account already used the free trial. Free trial Prisms were not added again.',
        );
      } else if (result.appliedPurchase) {
        Alert.alert(
          'SnapDex',
          `+${result.appliedPurchase.toLocaleString()} Prisms from your purchase were added to this account.`,
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SoftBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[
            styles.content,
            {
              paddingTop: insets.top + spacing.xl,
              paddingBottom: insets.bottom + spacing.lg,
            },
          ]}>
          <Text style={styles.brand}>SnapDex</Text>
          <Text style={styles.tagline}>Capture moments. Keep exploring.</Text>

          <GlassPanel style={styles.panel}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.body}>
              Sign in with a unique name. Each phone should use a different name
              for multiplayer.
            </Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor="rgba(88,65,64,0.4)"
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              style={styles.input}
            />

            <Button
              title={loading ? 'Connecting…' : 'Log in  →'}
              onPress={handleLogin}
              loading={loading}
              disabled={loading}
              style={styles.cta}
            />
          </GlassPanel>
        </View>
      </KeyboardAvoidingView>
    </SoftBackground>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    justifyContent: 'center',
  },
  brand: {
    fontSize: typography.size.hero,
    fontWeight: typography.weight.extrabold,
    color: colors.primary,
    textAlign: 'center',
  },
  tagline: {
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: typography.size.md,
  },
  panel: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    fontSize: typography.size.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.size.lg,
    color: colors.text,
    marginTop: spacing.sm,
  },
  cta: {marginTop: spacing.md},
});

export default LoginScreen;

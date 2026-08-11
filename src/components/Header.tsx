import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {useAppStore} from '../store/useAppStore';
import {borderRadius, colors, shadows, spacing, typography} from '../theme';
import {PrismBadge} from './PrismBadge';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showPrisms?: boolean;
  showXp?: boolean;
  showProfile?: boolean;
  prismBalance?: number;
  xpBalance?: number;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onSkip?: () => void;
  glass?: boolean;
  floating?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Header({
  title,
  subtitle,
  showPrisms,
  showXp,
  showProfile,
  prismBalance = 0,
  xpBalance = 0,
  left,
  right,
  onSkip,
  glass,
  floating,
  style,
}: HeaderProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const openPaywall = useAppStore(s => s.openPaywall);
  const userName = useAppStore(s => s.userName);
  const avatarUri = useAppStore(s => s.avatarUri);

  const openProfile = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.navigate('Profile' as never);
    } else {
      (navigation as {navigate: (name: string) => void}).navigate('Profile');
    }
  };

  const profileLeft = showProfile ? (
    <Pressable onPress={openProfile} style={styles.profileRow}>
      <View style={styles.avatar}>
        {avatarUri ? (
          <Image source={{uri: avatarUri}} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarText}>
            {userName.charAt(0).toUpperCase()}
          </Text>
        )}
      </View>
      <Text style={styles.profileName} numberOfLines={1}>
        {userName}
      </Text>
    </Pressable>
  ) : (
    left
  );

  return (
    <View
      style={[
        styles.wrap,
        {paddingTop: floating ? insets.top : Math.max(insets.top - 4, 0)},
        floating && styles.floating,
        style,
      ]}>
      <View style={[styles.bar, glass && styles.glassBar, glass && shadows.md]}>
        <View style={[styles.side, showProfile && styles.sideProfile]}>
          {profileLeft}
        </View>
        <View style={styles.center}>
          {!!title && (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          )}
          {!!subtitle && (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        <View style={[styles.side, styles.sideRight]}>
          {showXp ? (
            <View style={styles.xpBadge}>
              <Text style={styles.xpGem}>⭐</Text>
              <Text style={styles.xpAmount}>{xpBalance.toLocaleString()}</Text>
            </View>
          ) : null}
          {showPrisms ? (
            <PrismBadge
              amount={prismBalance}
              onPress={() => openPaywall('shop')}
            />
          ) : null}
          {onSkip ? (
            <Pressable onPress={onSkip} hitSlop={12} style={styles.skipChip}>
              <Text style={styles.skip}>Skip</Text>
            </Pressable>
          ) : null}
          {right}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.screen,
    zIndex: 20,
  },
  floating: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: spacing.sm,
  },
  glassBar: {
    backgroundColor: colors.glass,
    borderRadius: borderRadius.full,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.glassBorder,
    paddingVertical: spacing.xs,
  },
  side: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideProfile: {
    flex: 1,
    minWidth: 0,
    paddingRight: spacing.sm,
  },
  sideRight: {
    marginLeft: 'auto',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(251, 227, 106, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    gap: spacing.xs,
  },
  xpGem: {fontSize: 13},
  xpAmount: {
    color: colors.onTertiaryFixed,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryContainer,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.md,
  },
  profileName: {
    flexShrink: 1,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.extrabold,
    color: colors.primary,
  },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.extrabold,
    color: colors.primary,
  },
  subtitle: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  skipChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(225,227,228,0.55)',
  },
  skip: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
});

export default Header;

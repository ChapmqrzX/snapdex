import React, {useState} from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  FREE_TRIAL_PRISMS,
  PACKAGE_BLURBS,
  PACKAGE_IMAGES,
  PRISM_PACKAGES,
} from '../data/mockData';
import {useAppStore} from '../store/useAppStore';
import {animation, spacing, typography} from '../theme';
import type {PrismPackage} from '../types';

/** v0 “Anı koleksiyonu mağazası” palette */
const V = {
  bg: '#FFFFFF',
  coral: '#F0605A',
  coralSoft: '#FCDEDB',
  card: '#FDF3F4',
  mint: '#CFEEE9',
  turquoiseSoft: '#D5F2EF',
  prismSoft: '#D6ECFB',
  prism: '#1F8FD6',
  prismLite: '#4FC3F7',
  sun: '#B8912A',
  text: '#1A1F2C',
  muted: 'rgba(26, 31, 44, 0.62)',
  legal: 'rgba(26, 31, 44, 0.45)',
};

const pressSpring = {damping: 16, stiffness: 280, mass: 0.5};

function PrismIcon({size = 14}: {size?: number}) {
  const half = size / 2;
  return (
    <View style={{width: size, height: size, alignItems: 'center'}}>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: half * 0.72,
          borderRightWidth: half * 0.72,
          borderBottomWidth: half * 0.55,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: V.prismLite,
        }}
      />
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: half,
          borderRightWidth: half,
          borderTopWidth: half * 1.05,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: V.prism,
          marginTop: -1,
        }}
      />
    </View>
  );
}

function PackageTile({
  pkg,
  selected,
  onSelect,
}: {
  pkg: PrismPackage;
  selected: boolean;
  onSelect: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));
  const blurb = PACKAGE_BLURBS[pkg.id] ?? '';
  const [lead, ...rest] = blurb.split(' Prisms');
  const restText = rest.length ? ` Prisms${rest.join(' Prisms')}` : '';

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onSelect}
        onPressIn={() => {
          scale.value = withSpring(animation.pressScale, pressSpring);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, pressSpring);
        }}>
        <LinearGradient
          colors={[V.card, 'rgba(252, 222, 219, 0.4)']}
          start={{x: 0.5, y: 0}}
          end={{x: 0.5, y: 1}}
          style={[
            styles.tile,
            selected ? styles.tileSelected : styles.tileIdle,
          ]}>
          {pkg.badge ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>BEST VALUE</Text>
            </View>
          ) : null}

          <LinearGradient
            colors={[V.prismSoft, V.turquoiseSoft]}
            style={styles.gemWrap}>
            <Image source={PACKAGE_IMAGES[pkg.id]} style={styles.gemImage} />
          </LinearGradient>

          <Text style={styles.pkgName}>{pkg.name}</Text>
          <View style={styles.blurbRow}>
            <Text style={styles.pkgBlurb}>{lead.replace(/💎/g, '').trim()}</Text>
            <PrismIcon size={15} />
            <Text style={styles.pkgBlurb}>{restText}</Text>
          </View>
          <Text style={styles.pkgPrice}>{pkg.priceLabel}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

type PaywallBodyProps = {
  title?: string;
  subtitle?: string;
  showFreeTrial?: boolean;
  freeTrialFirst?: boolean;
  showSkip?: boolean;
  skipLabel?: string;
  onDone?: () => void;
};

export function PaywallBody({
  title = 'Power Up Your Memories!',
  subtitle = 'Buy Prisms to upgrade card rarity. Packs grant Prisms only — no bonus cards.',
  showFreeTrial = true,
  freeTrialFirst = false,
  showSkip = true,
  skipLabel = 'Not now — maybe later',
  onDone,
}: PaywallBodyProps) {
  const insets = useSafeAreaInsets();
  const [selectedId, setSelectedId] = useState('explorer');
  const hasUsedFreeTrial = useAppStore(s => s.hasUsedFreeTrial);
  const pendingFreeTrial = useAppStore(s => s.pendingFreeTrial);
  const purchasePackage = useAppStore(s => s.purchasePackage);
  const claimFreeTrial = useAppStore(s => s.claimFreeTrial);
  const skipPaywall = useAppStore(s => s.skipPaywall);

  const ctaScale = useSharedValue(1);
  const trialScale = useSharedValue(1);
  const skipScale = useSharedValue(1);
  const ctaStyle = useAnimatedStyle(() => ({
    transform: [{scale: ctaScale.value}],
  }));
  const trialStyle = useAnimatedStyle(() => ({
    transform: [{scale: trialScale.value}],
  }));
  const skipStyle = useAnimatedStyle(() => ({
    transform: [{scale: skipScale.value}],
  }));

  const finish = (message: string) => {
    Alert.alert('SnapDex', message);
    onDone?.();
  };

  const canShowTrial =
    showFreeTrial &&
    !pendingFreeTrial &&
    (freeTrialFirst || !hasUsedFreeTrial);

  const trialButton = canShowTrial ? (
    <Animated.View style={trialStyle}>
      <Pressable
        onPress={() => {
          const result = claimFreeTrial();
          if (!result.ok) {
            Alert.alert('SnapDex', result.message);
            return;
          }
          finish(result.message);
        }}
        onPressIn={() => {
          trialScale.value = withSpring(animation.pressScale, pressSpring);
        }}
        onPressOut={() => {
          trialScale.value = withSpring(1, pressSpring);
        }}
        style={styles.trialBtn}>
        <Text style={styles.trialTitle}>Start free trial</Text>
        <View style={styles.trialSubRow}>
          <Text style={styles.trialSub}>Begin with {FREE_TRIAL_PRISMS.toLocaleString()}</Text>
          <PrismIcon size={13} />
          <Text style={styles.trialSub}> — once per account</Text>
        </View>
      </Pressable>
    </Animated.View>
  ) : null;

  return (
    <View style={styles.flex}>
      <View pointerEvents="none" style={styles.blobMint} />
      <View pointerEvents="none" style={styles.blobCoral} />
      <View pointerEvents="none" style={styles.blobTurquoise} />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {paddingBottom: 150 + insets.bottom},
        ]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{subtitle}</Text>

        {freeTrialFirst ? trialButton : null}

        <View style={styles.packages}>
          {PRISM_PACKAGES.map(pkg => (
            <PackageTile
              key={pkg.id}
              pkg={pkg}
              selected={pkg.id === selectedId}
              onSelect={() => setSelectedId(pkg.id)}
            />
          ))}
        </View>

        {!freeTrialFirst ? trialButton : null}

        {showSkip ? (
          <Animated.View style={[styles.freeLinkWrap, skipStyle]}>
            <Pressable
              onPress={() => {
                skipPaywall();
                onDone?.();
              }}
              onPressIn={() => {
                skipScale.value = withSpring(0.96, pressSpring);
              }}
              onPressOut={() => {
                skipScale.value = withSpring(1, pressSpring);
              }}
              style={styles.freeLink}>
              <Text style={styles.freeText}>{skipLabel}</Text>
            </Pressable>
          </Animated.View>
        ) : null}
      </ScrollView>

      <LinearGradient
        colors={['rgba(255,255,255,0)', V.bg, V.bg]}
        locations={[0, 0.35, 1]}
        style={[styles.footer, {paddingBottom: insets.bottom + spacing.md}]}>
        <Animated.View style={ctaStyle}>
          <Pressable
            onPress={() => {
              const result = purchasePackage(selectedId);
              finish(result.message);
            }}
            onPressIn={() => {
              ctaScale.value = withSpring(0.95, pressSpring);
            }}
            onPressOut={() => {
              ctaScale.value = withSpring(1, pressSpring);
            }}
            style={styles.cta}>
            <Text style={styles.ctaText}>Get Prisms & Continue</Text>
            <Text style={styles.ctaArrow}>→</Text>
          </Pressable>
        </Animated.View>
        <Text style={styles.legal}>
          Packs grant Prisms only — used to upgrade card rarity. Skip anytime.
          When Prisms run out, offers return. (Demo billing — no real charge yet.)
        </Text>
      </LinearGradient>
    </View>
  );
}

/** Global overlay — opens when Prisms are depleted or shop is tapped */
export function PaywallModal() {
  const isPaywallOpen = useAppStore(s => s.isPaywallOpen);
  const paywallReason = useAppStore(s => s.paywallReason);
  const hasCompletedOnboarding = useAppStore(s => s.hasCompletedOnboarding);

  if (!hasCompletedOnboarding) {
    return null;
  }

  const depleted = paywallReason === 'depleted';

  return (
    <Modal
      visible={isPaywallOpen}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => useAppStore.getState().skipPaywall()}>
      <View style={styles.modalRoot}>
        <PaywallBody
          title={depleted ? 'Prisms depleted!' : 'Need more Prisms?'}
          subtitle={
            depleted
              ? 'Vault empty. Top up Prisms to keep upgrading — or skip for now.'
              : 'Packs add Prisms only (for rarity upgrades). Free trial once per account.'
          }
          showFreeTrial
          showSkip
          skipLabel="Not now"
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: V.bg,
    overflow: 'hidden',
  },
  modalRoot: {
    flex: 1,
    backgroundColor: V.bg,
    paddingTop: spacing.lg,
  },
  blobMint: {
    position: 'absolute',
    left: -64,
    top: 96,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: V.mint,
    opacity: 0.7,
  },
  blobCoral: {
    position: 'absolute',
    right: -80,
    top: 288,
    width: 288,
    height: 288,
    borderRadius: 144,
    backgroundColor: V.coralSoft,
    opacity: 0.7,
  },
  blobTurquoise: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 96,
    width: 288,
    height: 288,
    borderRadius: 144,
    backgroundColor: V.turquoiseSoft,
    opacity: 0.55,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
  },
  title: {
    fontSize: 30,
    fontWeight: typography.weight.extrabold,
    color: V.coral,
    textAlign: 'center',
    marginBottom: spacing.sm,
    lineHeight: 36,
  },
  body: {
    fontSize: typography.size.md,
    color: V.muted,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  packages: {gap: 14, marginTop: 8},
  tile: {
    borderRadius: 28,
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 32,
    alignItems: 'center',
    borderWidth: 2,
  },
  tileIdle: {
    borderColor: 'transparent',
  },
  tileSelected: {
    borderColor: 'rgba(240, 96, 90, 0.7)',
  },
  badge: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    backgroundColor: V.sun,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 2},
    elevation: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: typography.weight.extrabold,
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  gemWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(31, 143, 214, 0.2)',
  },
  gemImage: {
    width: 118,
    height: 118,
    resizeMode: 'cover',
  },
  pkgName: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
    color: V.text,
    marginBottom: 6,
  },
  blurbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 3,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  pkgBlurb: {
    fontSize: typography.size.md,
    color: V.muted,
    textAlign: 'center',
  },
  pkgPrice: {
    fontSize: 28,
    fontWeight: typography.weight.extrabold,
    color: V.coral,
  },
  trialBtn: {
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: 'rgba(253, 243, 244, 0.7)',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(240, 96, 90, 0.4)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  trialTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: V.coral,
  },
  trialSubRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  trialSub: {
    fontSize: typography.size.sm,
    color: V.muted,
  },
  freeLinkWrap: {alignItems: 'center', marginTop: 8},
  freeLink: {alignItems: 'center', paddingVertical: spacing.md},
  freeText: {
    color: V.muted,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.sm,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 28,
    gap: 8,
  },
  cta: {
    backgroundColor: V.coral,
    borderRadius: 999,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: V.coral,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 10},
    elevation: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: typography.size.md,
    fontWeight: typography.weight.extrabold,
  },
  ctaArrow: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: typography.weight.bold,
  },
  legal: {
    textAlign: 'center',
    fontSize: typography.size.xs,
    color: V.legal,
  },
});

export default PaywallModal;

import React, {memo, useEffect, useId, useMemo, useState} from 'react';
import {
  ColorValue,
  Image,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

type GradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];
type GradientLocations = readonly [number, number, ...number[]];

function asGradientColors(colors: string[]): GradientColors {
  return colors as unknown as GradientColors;
}

function asGradientLocations(
  locations?: number[],
): GradientLocations | undefined {
  if (!locations || locations.length < 2) {
    return undefined;
  }
  return locations as unknown as GradientLocations;
}

/** FIFA-style shield — matches v0 clip-path:
 * polygon(7% 0%, 93% 0%, 100% 5%, 100% 78%, 50% 100%, 0% 78%, 0% 5%)
 */
const SHIELD_PATH =
  'M7 0 L93 0 L100 5 L100 78 L50 100 L0 78 L0 5 Z';

const INNER_SHIELD_PATH =
  'M8.2 1.4 L91.8 1.4 L98.2 5.8 L98.2 77.2 L50 97.6 L1.8 77.2 L1.8 5.8 Z';

const CARD_ASPECT = 3 / 4.3;

/** Exclusive palette for Iconic score 99 — not used by any other tier */
const MYTHIC_99 = {
  glow: 'rgba(199, 125, 255, 0.72)',
  glowShadow: '#C77DFF',
  borderColors: [
    '#7CFFEE',
    '#C77DFF',
    '#FF6EC7',
    '#5CE1FF',
    '#E0B0FF',
    '#A8FFE8',
    '#FF9DE2',
  ],
  borderLocations: [0, 0.16, 0.32, 0.48, 0.64, 0.8, 1],
  bodyColors: ['#050014', '#14082F', '#061A22', '#0A0418'],
  bodyLocations: [0, 0.35, 0.7, 1],
  photoBorderColors: ['#7CFFEE', '#C77DFF', '#FF6EC7', '#5CE1FF', '#E8C4FF'],
  photoBorderLocations: [0, 0.25, 0.5, 0.75, 1],
  auraColors: [
    'rgba(124,255,238,0.45)',
    'transparent',
    'rgba(199,125,255,0.4)',
    'transparent',
    'rgba(255,110,199,0.38)',
    'transparent',
    'rgba(92,225,255,0.35)',
  ] as const,
  score: '#B8FFF9',
  scoreGlow: 'rgba(255, 110, 199, 0.95)',
  location: '#E8D5FF',
  title: '#F5ECFF',
  badgeBg: ['#1A0A2E', '#0A1E28'] as string[],
  badgeText: '#7CFFEE',
  badgeBorder: '#FF6EC7',
  sheen: 'rgba(124,255,238,0.7)',
  photoShadow: '#C77DFF',
};

export type MemoryCardRarity =
  | 'common'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'iconic';

export interface MemoryCardProps {
  rarity: MemoryCardRarity;
  imageUri: string;
  /** Tried in order after imageUri fails */
  imageUris?: string[];
  title: string;
  location: string;
  score?: number;
  likes?: string | number;
  discovery?: number;
  date?: string;
  /** Shown when photo fails to load */
  fallbackEmoji?: string;
  /** Card width in dp. Height is derived from FIFA shield aspect. */
  width?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  showStats?: boolean;
  /** Slow spin for Mythic 99 — only on collection shelf, never detail/upgrade */
  enableSpin?: boolean;
}

interface RarityConfig {
  label: string;
  letter: string;
  /** Outer metallic frame */
  borderColors: string[];
  borderLocations?: number[];
  /** Card face fill */
  bodyColors: string[];
  bodyLocations?: number[];
  /** Square photo frame */
  photoBorderColors: string[];
  photoBorderLocations?: number[];
  glowColor: string;
  scoreColor: string;
  locationColor: string;
  titleColor: string;
  badgeBg: string[];
  badgeText: string;
  badgeBorder: string;
  sheenColor: string;
  statLabel: string;
  statValue: string;
  showCrystals: boolean;
  showFlares: boolean;
}

const RARITY_CONFIG: Record<MemoryCardRarity, RarityConfig> = {
  common: {
    label: 'COMMON',
    letter: 'C',
    borderColors: ['#D6DADE', '#9AA2AA', '#ECEFF1', '#8F979E'],
    borderLocations: [0, 0.38, 0.62, 1],
    bodyColors: ['#F6F7F8', '#E3E6E9', '#CFD4D9'],
    bodyLocations: [0, 0.46, 1],
    photoBorderColors: ['#FFFFFF', '#A9B0B7', '#F1F3F5'],
    photoBorderLocations: [0, 0.55, 1],
    glowColor: 'rgba(120, 130, 140, 0.35)',
    scoreColor: '#1A1D21',
    locationColor: '#3A4046',
    titleColor: '#1A1D21',
    badgeBg: ['#9AA2AA', '#6E767E'],
    badgeText: '#FFFFFF',
    badgeBorder: '#C5CCD2',
    sheenColor: 'rgba(255,255,255,0.55)',
    statLabel: '#6E767E',
    statValue: '#2A2F34',
    showCrystals: false,
    showFlares: false,
  },
  rare: {
    label: 'RARE',
    letter: 'R',
    borderColors: ['#F0C08A', '#A8672C', '#6EE6EA', '#C78843', '#35B8C4'],
    borderLocations: [0, 0.3, 0.55, 0.78, 1],
    bodyColors: ['#0F2A30', '#123C44', '#2A2118'],
    bodyLocations: [0, 0.44, 1],
    photoBorderColors: ['#7CF0F5', '#B9793A', '#E8C9A0'],
    photoBorderLocations: [0, 0.55, 1],
    glowColor: 'rgba(64, 208, 220, 0.45)',
    scoreColor: '#7CF0F5',
    locationColor: '#E8C9A0',
    titleColor: '#F5FBFC',
    badgeBg: ['#0F3A42', '#123C44'],
    badgeText: '#7CF0F5',
    badgeBorder: '#C78843',
    sheenColor: 'rgba(180,245,250,0.35)',
    statLabel: '#6EE6EA',
    statValue: '#E8C9A0',
    showCrystals: false,
    showFlares: false,
  },
  epic: {
    label: 'EPIC',
    letter: 'E',
    borderColors: ['#F472D0', '#7B2FF7', '#FF4FD8', '#4C1D95', '#FF7AE0'],
    borderLocations: [0, 0.34, 0.58, 0.82, 1],
    bodyColors: ['#1B0733', '#2D0B52', '#14041F'],
    bodyLocations: [0, 0.46, 1],
    photoBorderColors: ['#FF86E4', '#7B2FF7', '#FFB4F0'],
    photoBorderLocations: [0, 0.52, 1],
    glowColor: 'rgba(232, 80, 214, 0.55)',
    scoreColor: '#FFB4F0',
    locationColor: '#FF86E4',
    titleColor: '#FFF0FB',
    badgeBg: ['#2D0B52', '#1B0733'],
    badgeText: '#FFB4F0',
    badgeBorder: '#FF4FD8',
    sheenColor: 'rgba(255,134,228,0.4)',
    statLabel: '#D48BFF',
    statValue: '#FFB4F0',
    showCrystals: false,
    showFlares: false,
  },
  legendary: {
    label: 'LEGENDARY',
    letter: 'L',
    borderColors: [
      '#FFE9A8',
      '#C9962F',
      '#FFF6CF',
      '#A97C1C',
      '#FFDF8A',
      '#7A5A10',
    ],
    borderLocations: [0, 0.22, 0.44, 0.66, 0.86, 1],
    bodyColors: ['#071A4D', '#0D2A7A', '#041033'],
    bodyLocations: [0, 0.4, 1],
    photoBorderColors: ['#FFF3C4', '#C99A2E', '#FFE8A3'],
    photoBorderLocations: [0, 0.5, 1],
    glowColor: 'rgba(255, 205, 90, 0.55)',
    scoreColor: '#FFE9A8',
    locationColor: '#FFDF8A',
    titleColor: '#FFFFFF',
    badgeBg: ['#FFE9A8', '#C9962F'],
    badgeText: '#071A4D',
    badgeBorder: '#FFF6CF',
    sheenColor: 'rgba(255,233,168,0.45)',
    statLabel: '#C9962F',
    statValue: '#FFE9A8',
    showCrystals: true,
    showFlares: false,
  },
  iconic: {
    label: 'ICONIC',
    letter: 'I',
    // Conic rainbow approximated as multi-stop linear (RN has no conic)
    borderColors: [
      '#FFF8E1',
      '#8EF0FF',
      '#B28CFF',
      '#FF8AD4',
      '#FFD98A',
      '#7DFFD0',
      '#9EC2FF',
      '#FFF8E1',
    ],
    borderLocations: [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1],
    bodyColors: ['#08080C', '#14121C', '#05050A'],
    bodyLocations: [0, 0.44, 1],
    photoBorderColors: [
      '#FFF6D6',
      '#9FF0FF',
      '#C9A5FF',
      '#FFA5E0',
      '#FFE3A5',
      '#A5FFE0',
      '#FFF6D6',
    ],
    photoBorderLocations: [0, 0.18, 0.34, 0.5, 0.68, 0.84, 1],
    glowColor: 'rgba(255, 235, 180, 0.48)',
    scoreColor: '#FFFFFF',
    locationColor: '#F5F5F7',
    titleColor: '#FFFFFF',
    badgeBg: ['#FFFFFF', '#F0F0F5'],
    badgeText: '#08080C',
    badgeBorder: '#8EF0FF',
    sheenColor: 'rgba(255,255,255,0.7)',
    statLabel: '#B28CFF',
    statValue: '#FFFFFF',
    showCrystals: false,
    showFlares: true,
  },
};

function formatLikes(likes?: string | number): string {
  if (likes == null) {
    return '—';
  }
  if (typeof likes === 'string') {
    return likes;
  }
  if (likes >= 1_000_000) {
    return `${(likes / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (likes >= 1_000) {
    return `${(likes / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(likes);
}

function ShieldSilhouette({
  width,
  height,
  borderColors,
  borderLocations,
  bodyColors,
  bodyLocations,
  gradientId,
}: {
  width: number;
  height: number;
  borderColors: string[];
  borderLocations?: number[];
  bodyColors: string[];
  bodyLocations?: number[];
  gradientId: string;
}) {
  const borderStops =
    borderLocations ?? borderColors.map((_, i, a) => i / (a.length - 1));
  const bodyStops =
    bodyLocations ?? bodyColors.map((_, i, a) => i / (a.length - 1));
  const borderId = `${gradientId}-border`;
  const bodyId = `${gradientId}-body`;

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}>
      <Defs>
        <SvgLinearGradient id={borderId} x1="0" y1="0" x2="1" y2="1">
          {borderColors.map((c, i) => (
            <Stop key={`b-${i}`} offset={borderStops[i]} stopColor={c} />
          ))}
        </SvgLinearGradient>
        <SvgLinearGradient id={bodyId} x1="0.5" y1="0" x2="0.5" y2="1">
          {bodyColors.map((c, i) => (
            <Stop key={`f-${i}`} offset={bodyStops[i]} stopColor={c} />
          ))}
        </SvgLinearGradient>
      </Defs>
      <Path d={SHIELD_PATH} fill={`url(#${borderId})`} />
      <Path d={INNER_SHIELD_PATH} fill={`url(#${bodyId})`} />
    </Svg>
  );
}

function Crystal({
  size,
  colors,
  style,
}: {
  size: number;
  colors: string[];
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{width: size, height: size * 1.35}, style]} pointerEvents="none">
      <LinearGradient
        colors={asGradientColors(colors)}
        start={{x: 0.2, y: 0}}
        end={{x: 0.8, y: 1}}
        style={styles.crystal}>
        <LinearGradient
          colors={['rgba(255,255,255,0.75)', 'transparent']}
          style={styles.crystalFacet}
        />
      </LinearGradient>
    </View>
  );
}

function FloatingOrnaments({
  config,
  photoSize,
}: {
  config: RarityConfig;
  photoSize: number;
}) {
  if (!config.showCrystals && !config.showFlares) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {config.showCrystals ? (
        <>
          <Crystal
            size={photoSize * 0.18}
            colors={['#FFF6CF', '#C9962F', '#7A5A10']}
            style={[styles.crystalA, {right: -photoSize * 0.06}]}
          />
          <Crystal
            size={photoSize * 0.12}
            colors={['#FFE9A8', '#A97C1C', '#5A4208']}
            style={[styles.crystalB, {right: -photoSize * 0.02}]}
          />
          <Crystal
            size={photoSize * 0.09}
            colors={['#FFFDF5', '#FFDF8A', '#C9962F']}
            style={[styles.crystalC, {right: photoSize * 0.02}]}
          />
        </>
      ) : null}

      {config.showFlares ? (
        <>
          <LinearGradient
            colors={[
              'transparent',
              'rgba(255,255,255,0.55)',
              'transparent',
            ]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={[styles.flareBand, {width: photoSize * 0.22}]}
          />
          {[0, 1, 2, 3, 4, 5].map(i => (
            <View
              key={`spark-${i}`}
              style={[
                styles.spark,
                {
                  top: `${12 + i * 14}%`,
                  left: `${8 + ((i * 17) % 70)}%`,
                  opacity: 0.45 + (i % 3) * 0.18,
                  transform: [{scale: 0.7 + (i % 4) * 0.2}, {rotate: '45deg'}],
                },
              ]}
            />
          ))}
          <View style={[styles.spark, styles.sparkEdge]} />
          <View style={[styles.spark, styles.sparkEdgeB]} />
          <View style={[styles.spark, styles.sparkEdgeC]} />
        </>
      ) : null}
    </View>
  );
}

function SheenSweep({color, cardWidth}: {color: string; cardWidth: number}) {
  const progress = useSharedValue(0);
  const barWidth = Math.max(12, cardWidth * 0.07);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, {duration: 4800, easing: Easing.inOut(Easing.ease)}),
      -1,
      false,
    );
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    transform: [
      {translateX: -barWidth + progress.value * (cardWidth + barWidth * 2)},
      {skewX: '-16deg'},
    ],
  }));

  return (
    <View style={styles.sheenClip} pointerEvents="none">
      <Animated.View style={[styles.sheenTrack, {width: barWidth}, style]}>
        <LinearGradient
          colors={['transparent', color, 'transparent']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.sheenBar}
        />
      </Animated.View>
    </View>
  );
}

function MemoryCardComponent({
  rarity,
  imageUri,
  imageUris,
  title,
  location,
  score = 80,
  likes,
  discovery,
  date,
  fallbackEmoji = '📸',
  width = 220,
  onPress,
  style,
  showStats = true,
  enableSpin = false,
}: MemoryCardProps) {
  const config = RARITY_CONFIG[rarity];
  const gradientId = useId().replace(/:/g, '');
  const height = width / CARD_ASPECT;
  const contentPad = width * 0.09;
  const photoSize = width - contentPad * 2;
  const isPerfect99 = score === 99;
  const shouldSpin = enableSpin && isPerfect99;
  const spin = useSharedValue(0);
  const mythicPulse = useSharedValue(0);
  const mythicActive = useSharedValue(0);
  const spinActive = useSharedValue(0);

  const candidates = useMemo(() => {
    const list: string[] = [];
    for (const uri of [imageUri, ...(imageUris || [])]) {
      if (uri && !list.includes(uri)) {
        list.push(uri);
      }
    }
    return list;
  }, [imageUri, imageUris]);

  const [uriIndex, setUriIndex] = useState(0);
  const activeUri = candidates[uriIndex];
  const photoFailed = !activeUri || uriIndex >= candidates.length;

  const candidatesKey = useMemo(
    () => candidates.map(u => `${u.length}:${u.slice(0, 32)}`).join('|'),
    [candidates],
  );

  useEffect(() => {
    setUriIndex(0);
  }, [candidatesKey]);

  useEffect(() => {
    mythicActive.value = isPerfect99 ? 1 : 0;
    spinActive.value = shouldSpin ? 1 : 0;

    if (isPerfect99) {
      mythicPulse.value = withRepeat(
        withTiming(1, {duration: 2200, easing: Easing.inOut(Easing.ease)}),
        -1,
        true,
      );
    } else {
      cancelAnimation(mythicPulse);
      mythicPulse.value = withTiming(0, {duration: 180});
    }

    if (shouldSpin) {
      spin.value = 0;
      spin.value = withRepeat(
        withTiming(360, {duration: 8000, easing: Easing.linear}),
        -1,
        false,
      );
    } else {
      cancelAnimation(spin);
      spin.value = withTiming(0, {duration: 200});
    }

    return () => {
      cancelAnimation(spin);
      cancelAnimation(mythicPulse);
    };
  }, [
    isPerfect99,
    shouldSpin,
    mythicActive,
    mythicPulse,
    spin,
    spinActive,
  ]);

  // Horizontal spin (around vertical axis) — shelf only
  const spinStyle = useAnimatedStyle(() => {
    const deg = spinActive.value ? spin.value : 0;
    return {
      transform: [{perspective: 1200}, {rotateY: `${deg}deg`}],
    };
  });

  const mythicGlowStyle = useAnimatedStyle(() => {
    if (!mythicActive.value) {
      return {opacity: 0.85, shadowOpacity: 0.4};
    }
    return {
      opacity: 0.55 + mythicPulse.value * 0.4,
      shadowOpacity: 0.55 + mythicPulse.value * 0.4,
    };
  });

  const stats = useMemo(
    () => [
      {label: 'RARITY', value: config.letter},
      {label: 'LIKES', value: formatLikes(likes)},
      {
        label: 'DISCOVERY',
        value: discovery != null ? String(discovery) : '—',
      },
      {label: 'DATE', value: date ?? '—'},
    ],
    [config.letter, likes, discovery, date],
  );

  const body = (
    <View style={[styles.root, {width, height}, style]}>
      <Animated.View style={[styles.spinLayer, spinStyle]}>
      {/* Soft ambient glow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            backgroundColor: isPerfect99 ? MYTHIC_99.glow : config.glowColor,
            shadowColor: isPerfect99 ? MYTHIC_99.glowShadow : config.glowColor,
          },
          isPerfect99 && styles.mythicGlow,
          mythicGlowStyle,
        ]}
      />

      {isPerfect99 ? (
        <LinearGradient
          pointerEvents="none"
          colors={[...MYTHIC_99.auraColors]}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.mythicAura}
        />
      ) : null}

      <ShieldSilhouette
        width={width}
        height={height}
        borderColors={
          isPerfect99 ? MYTHIC_99.borderColors : config.borderColors
        }
        borderLocations={
          isPerfect99 ? MYTHIC_99.borderLocations : config.borderLocations
        }
        bodyColors={isPerfect99 ? MYTHIC_99.bodyColors : config.bodyColors}
        bodyLocations={
          isPerfect99 ? MYTHIC_99.bodyLocations : config.bodyLocations
        }
        gradientId={gradientId}
      />

      {/* Top gloss */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          isPerfect99 ? 'rgba(124,255,238,0.32)' : 'rgba(255,255,255,0.12)',
          'transparent',
        ]}
        style={styles.topGloss}
      />

      {rarity === 'legendary' || rarity === 'iconic' ? (
        <SheenSweep
          color={isPerfect99 ? MYTHIC_99.sheen : config.sheenColor}
          cardWidth={width}
        />
      ) : null}

      <View
        style={[
          styles.content,
          {
            paddingHorizontal: contentPad,
            paddingTop: height * 0.07,
            paddingBottom: height * 0.1,
          },
        ]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text
              style={[
                styles.score,
                {
                  color: isPerfect99 ? MYTHIC_99.score : config.scoreColor,
                  fontSize: width * 0.145,
                  textShadowColor: isPerfect99
                    ? MYTHIC_99.scoreGlow
                    : 'transparent',
                  textShadowRadius: isPerfect99 ? 12 : 0,
                  textShadowOffset: {width: 0, height: 0},
                },
              ]}
              numberOfLines={1}>
              {score}
            </Text>
            <View style={styles.locationRow}>
              <Text
                style={[
                  styles.pin,
                  {
                    color: isPerfect99
                      ? MYTHIC_99.location
                      : config.locationColor,
                  },
                ]}>
                📍
              </Text>
              <Text
                style={[
                  styles.location,
                  {
                    color: isPerfect99
                      ? MYTHIC_99.location
                      : config.locationColor,
                    fontSize: Math.max(9, width * 0.038),
                  },
                ]}
                numberOfLines={1}>
                {location.toUpperCase()}
              </Text>
            </View>
          </View>

          <LinearGradient
            colors={asGradientColors(
              isPerfect99 ? MYTHIC_99.badgeBg : config.badgeBg,
            )}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={[
              styles.badge,
              {
                borderColor: isPerfect99
                  ? MYTHIC_99.badgeBorder
                  : config.badgeBorder,
              },
            ]}>
            <Text
              style={[
                styles.badgeText,
                {
                  color: isPerfect99 ? MYTHIC_99.badgeText : config.badgeText,
                  fontSize: Math.max(8, width * 0.032),
                },
              ]}>
              {config.label}
            </Text>
          </LinearGradient>
        </View>

        {/* Square photo — never distort */}
        <View
          style={[
            styles.photoOuter,
            {
              width: '100%',
              aspectRatio: 1,
              marginTop: height * 0.02,
            },
            Platform.select({
              ios: {
                shadowColor: isPerfect99
                  ? MYTHIC_99.photoShadow
                  : config.photoBorderColors[0],
                shadowOffset: {width: 0, height: 4},
                shadowOpacity: isPerfect99 ? 0.85 : 0.45,
                shadowRadius: isPerfect99 ? 16 : 8,
              },
              android: {
                elevation: isPerfect99 ? 14 : rarity === 'common' ? 3 : 8,
              },
            }),
          ]}>
          <LinearGradient
            colors={asGradientColors(
              isPerfect99
                ? MYTHIC_99.photoBorderColors
                : config.photoBorderColors,
            )}
            locations={asGradientLocations(
              isPerfect99
                ? MYTHIC_99.photoBorderLocations
                : config.photoBorderLocations,
            )}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.photoBorder}>
            <View style={styles.photoInner}>
              {photoFailed ? (
                <View style={styles.photoFallback}>
                  <Text style={styles.photoFallbackEmoji}>{fallbackEmoji}</Text>
                </View>
              ) : (
                <Image
                  key={activeUri}
                  source={{uri: activeUri}}
                  style={styles.photo}
                  resizeMode="cover"
                  onError={() => setUriIndex(i => i + 1)}
                />
              )}
            </View>
          </LinearGradient>

          {!photoFailed ? (
            <FloatingOrnaments config={config} photoSize={photoSize} />
          ) : null}
        </View>

        <Text
          style={[
            styles.title,
            {
              color: isPerfect99 ? MYTHIC_99.title : config.titleColor,
              fontSize: Math.max(11, width * 0.055),
              marginTop: height * 0.025,
              textShadowColor: isPerfect99
                ? 'rgba(124,255,238,0.55)'
                : 'transparent',
              textShadowRadius: isPerfect99 ? 8 : 0,
              textShadowOffset: {width: 0, height: 0},
            },
          ]}
          numberOfLines={1}>
          {title.toUpperCase()}
        </Text>

        {showStats ? (
          <View style={styles.statsRow}>
            {stats.map(stat => (
              <View key={stat.label} style={styles.statCell}>
                <Text
                  style={[
                    styles.statLabel,
                    {
                      color: config.statLabel,
                      fontSize: Math.max(7, width * 0.028),
                    },
                  ]}>
                  {stat.label}
                </Text>
                <Text
                  style={[
                    styles.statValue,
                    {
                      color: config.statValue,
                      fontSize: Math.max(10, width * 0.042),
                    },
                  ]}
                  numberOfLines={1}>
                  {stat.value}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      </Animated.View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${config.label} memory card ${title}`}>
        {body}
      </Pressable>
    );
  }

  return body;
}

export const MemoryCard = memo(MemoryCardComponent);
export default MemoryCard;

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    overflow: 'visible',
  },
  spinLayer: {
    width: '100%',
    height: '100%',
    backfaceVisibility: 'visible',
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 40,
    opacity: 0.85,
  },
  mythicGlow: {
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    shadowColor: '#C77DFF',
    shadowOffset: {width: 0, height: 0},
    shadowRadius: 18,
    elevation: 12,
  },
  mythicAura: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  topGloss: {
    position: 'absolute',
    top: '5%',
    left: '8%',
    right: '8%',
    height: '28%',
  },
  sheenClip: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    zIndex: 4,
  },
  sheenTrack: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    opacity: 0.4,
  },
  sheenBar: {
    flex: 1,
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    justifyContent: 'flex-start',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexShrink: 1,
    paddingRight: 6,
  },
  score: {
    fontWeight: '800',
    letterSpacing: -1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -2,
    gap: 2,
  },
  pin: {
    fontSize: 9,
  },
  location: {
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
  },
  badgeText: {
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  photoOuter: {
    alignSelf: 'center',
    zIndex: 3,
    overflow: 'visible',
  },
  photoBorder: {
    width: '100%',
    aspectRatio: 1,
    padding: 2,
  },
  photoInner: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#0A0A0C',
  },
  photo: {
    width: '100%',
    aspectRatio: 1,
  },
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#141A22',
    aspectRatio: 1,
  },
  photoFallbackEmoji: {
    fontSize: 36,
  },
  title: {
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 1.2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontWeight: '600',
    letterSpacing: 0.4,
    opacity: 0.85,
    marginBottom: 2,
  },
  statValue: {
    fontWeight: '800',
  },
  crystal: {
    flex: 1,
    transform: [{rotate: '28deg'}],
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  crystalFacet: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: '40%',
    bottom: '35%',
  },
  crystalA: {
    position: 'absolute',
    top: '18%',
    zIndex: 5,
  },
  crystalB: {
    position: 'absolute',
    top: '42%',
    zIndex: 5,
  },
  crystalC: {
    position: 'absolute',
    top: '62%',
    zIndex: 5,
  },
  flareBand: {
    position: 'absolute',
    top: '-10%',
    bottom: '-10%',
    right: '18%',
    opacity: 0.85,
  },
  spark: {
    position: 'absolute',
    width: 5,
    height: 5,
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFF8E1',
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 2,
  },
  sparkEdge: {
    top: '8%',
    right: '6%',
    width: 6,
    height: 6,
    opacity: 0.9,
    transform: [{rotate: '45deg'}],
  },
  sparkEdgeB: {
    bottom: '22%',
    left: '4%',
    width: 4,
    height: 4,
    opacity: 0.7,
    transform: [{rotate: '45deg'}],
  },
  sparkEdgeC: {
    top: '48%',
    right: '-2%',
    width: 7,
    height: 7,
    opacity: 0.85,
    transform: [{rotate: '45deg'}],
  },
});

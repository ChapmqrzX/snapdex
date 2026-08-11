import React, {memo, useEffect, useMemo, useState} from 'react';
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
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type {Rarity} from '../theme';
import {getCardRarity} from '../theme/cardRarity';
import {CardBack} from './pokemonCard/CardBack';
import {CardFrame} from './pokemonCard/CardFrame';
import {HoloOverlay} from './pokemonCard/HoloOverlay';

type GradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

function asGradientColors(colors: string[]): GradientColors {
  return colors as unknown as GradientColors;
}

/** Pokémon TCG aspect (~2.5 × 3.5) */
const CARD_ASPECT = 2.5 / 3.5;

export type MemoryCardRarity = Rarity;

export interface MemoryCardProps {
  rarity: MemoryCardRarity;
  imageUri: string;
  imageUris?: string[];
  originalImageUri?: string;
  title: string;
  location: string;
  score?: number;
  likes?: string | number;
  discovery?: number;
  date?: string;
  flavorText?: string;
  fallbackEmoji?: string;
  width?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  showStats?: boolean;
  /** Kept for API compat — slow idle spin on iconic shelf cards */
  enableSpin?: boolean;
  enableFlip?: boolean;
  showOriginal?: boolean;
  onToggleOriginal?: () => void;
}

function MemoryCardComponent({
  rarity,
  imageUri,
  imageUris,
  originalImageUri,
  title,
  location,
  score = 80,
  discovery,
  date,
  flavorText,
  fallbackEmoji = '📸',
  width = 220,
  onPress,
  style,
  enableSpin = false,
  enableFlip = false,
  showOriginal = false,
  onToggleOriginal,
}: MemoryCardProps) {
  const visual = getCardRarity(rarity);
  const height = width / CARD_ASPECT;
  const pad = width * 0.055;
  const [flipped, setFlipped] = useState(false);
  const [uriIndex, setUriIndex] = useState(0);
  const [showOrig, setShowOrig] = useState(showOriginal);
  const flip = useSharedValue(0);
  const glowPulse = useSharedValue(0);
  const spin = useSharedValue(0);

  const candidates = useMemo(() => {
    const list: string[] = [];
    for (const uri of [imageUri, ...(imageUris || [])]) {
      if (uri && !list.includes(uri)) {
        list.push(uri);
      }
    }
    return list;
  }, [imageUri, imageUris]);

  useEffect(() => {
    setUriIndex(0);
  }, [imageUri, imageUris]);

  useEffect(() => {
    setShowOrig(showOriginal);
  }, [showOriginal]);

  useEffect(() => {
    if (!visual.glowPulse) {
      glowPulse.value = 0;
      return;
    }
    glowPulse.value = withRepeat(
      withTiming(1, {duration: 2200, easing: Easing.inOut(Easing.ease)}),
      -1,
      true,
    );
  }, [glowPulse, visual.glowPulse]);

  useEffect(() => {
    flip.value = withTiming(flipped ? 1 : 0, {duration: 520});
  }, [flipped, flip]);

  useEffect(() => {
    if (!enableSpin || rarity !== 'iconic') {
      spin.value = 0;
      return;
    }
    spin.value = withRepeat(
      withTiming(360, {duration: 14000, easing: Easing.linear}),
      -1,
      false,
    );
  }, [enableSpin, rarity, spin]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      {perspective: 900},
      {rotateY: `${interpolate(flip.value, [0, 1], [0, 180])}deg`},
    ],
    opacity: flip.value > 0.5 ? 0 : 1,
    zIndex: flip.value > 0.5 ? 0 : 1,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      {perspective: 900},
      {rotateY: `${interpolate(flip.value, [0, 1], [180, 360])}deg`},
    ],
    opacity: flip.value > 0.5 ? 1 : 0,
    zIndex: flip.value > 0.5 ? 1 : 0,
  }));

  const glowStyle = useAnimatedStyle(() => {
    if (!visual.glowPulse) {
      return {opacity: 0.75};
    }
    return {
      opacity: interpolate(glowPulse.value, [0, 1], [0.35, 0.95]),
      transform: [{scale: interpolate(glowPulse.value, [0, 1], [1, 1.04])}],
    };
  });

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{rotate: `${spin.value}deg`}],
  }));

  const power = discovery ?? score;
  const displayUri =
    showOrig && originalImageUri
      ? originalImageUri
      : candidates[Math.min(uriIndex, Math.max(0, candidates.length - 1))] ?? '';

  const handlePress = () => {
    if (enableFlip) {
      setFlipped(v => !v);
      return;
    }
    onPress?.();
  };

  const toggleOriginal = () => {
    if (onToggleOriginal) {
      onToggleOriginal();
      return;
    }
    setShowOrig(v => !v);
  };

  const face = (
    <View style={[styles.face, {width, height}]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {backgroundColor: visual.glowColor, shadowColor: visual.glowColor},
          glowStyle,
        ]}
      />
      <CardFrame width={width} height={height} rarity={rarity} />

      {visual.faceGradient ? (
        <LinearGradient
          pointerEvents="none"
          colors={asGradientColors(visual.faceGradient)}
          style={styles.faceSheen}
        />
      ) : null}

      <View
        style={[
          styles.content,
          {
            paddingHorizontal: pad,
            paddingTop: pad * 1.1,
            paddingBottom: pad * 1.2,
          },
        ]}>
        <View style={styles.topBar}>
          <Text
            style={[
              styles.title,
              {color: visual.titleColor, fontSize: Math.max(11, width * 0.055)},
            ]}
            numberOfLines={1}>
            {title}
          </Text>
          <View style={[styles.powerPill, {backgroundColor: visual.powerBg}]}>
            <Text style={[styles.powerLabel, {color: visual.powerColor}]}>
              {visual.letter}
            </Text>
            <Text
              style={[
                styles.powerValue,
                {
                  color: visual.powerColor,
                  fontSize: Math.max(12, width * 0.055),
                },
              ]}>
              {power}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.windowOuter,
            Platform.select({
              ios: {
                shadowColor: visual.windowBorderColors[0],
                shadowOffset: {width: 0, height: 3},
                shadowOpacity: 0.4,
                shadowRadius: 6,
              },
              android: {elevation: rarity === 'common' ? 2 : 6},
            }),
          ]}>
          <LinearGradient
            colors={asGradientColors(visual.windowBorderColors)}
            locations={
              visual.windowBorderLocations as
                | [number, number, ...number[]]
                | undefined
            }
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.windowBorder}>
            <View style={styles.windowInner}>
              {displayUri ? (
                <Image
                  source={{uri: displayUri}}
                  style={styles.photo}
                  resizeMode="cover"
                  onError={() => setUriIndex(i => i + 1)}
                />
              ) : (
                <View style={styles.photoFallback}>
                  <Text style={styles.photoFallbackEmoji}>{fallbackEmoji}</Text>
                </View>
              )}
              {visual.holo ? <HoloOverlay active /> : null}
            </View>
          </LinearGradient>
        </View>

        <View style={styles.bottomBand}>
          <View style={styles.metaRow}>
            <Text
              style={[
                styles.meta,
                {color: visual.metaColor, fontSize: Math.max(9, width * 0.034)},
              ]}
              numberOfLines={1}>
              {location}
            </Text>
            <Text
              style={[
                styles.meta,
                {color: visual.metaColor, fontSize: Math.max(9, width * 0.034)},
              ]}>
              {date ?? '—'}
            </Text>
          </View>
          <Text
            style={[
              styles.flavor,
              {
                color: visual.flavorColor,
                fontSize: Math.max(8, width * 0.032),
              },
            ]}
            numberOfLines={2}>
            {flavorText ?? visual.flavorText}
          </Text>
          {originalImageUri ? (
            <Pressable onPress={toggleOriginal} hitSlop={8}>
              <Text style={[styles.originalToggle, {color: visual.metaColor}]}>
                {showOrig ? 'Stilize gör' : 'Orijinali gör'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );

  const body = (
    <Animated.View style={[styles.root, {width, height}, style, spinStyle]}>
      {enableFlip ? (
        <>
          <Animated.View style={[styles.flipFace, frontStyle]}>
            {face}
          </Animated.View>
          <Animated.View style={[styles.flipFace, backStyle]}>
            <CardBack width={width} height={height} />
          </Animated.View>
        </>
      ) : (
        face
      )}
    </Animated.View>
  );

  if (onPress || enableFlip) {
    return (
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`${visual.label} memory card ${title}`}>
        {body}
      </Pressable>
    );
  }

  return body;
}

export const MemoryCard = memo(MemoryCardComponent);
export default MemoryCard;

const styles = StyleSheet.create({
  root: {position: 'relative'},
  flipFace: {
    ...StyleSheet.absoluteFillObject,
    backfaceVisibility: 'hidden',
  },
  face: {position: 'relative', overflow: 'visible'},
  glow: {
    ...StyleSheet.absoluteFillObject,
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: 22,
  },
  faceSheen: {...StyleSheet.absoluteFillObject, zIndex: 1},
  content: {...StyleSheet.absoluteFillObject, zIndex: 2},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 6,
  },
  title: {flex: 1, fontWeight: '800', letterSpacing: 0.4},
  powerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  powerLabel: {fontSize: 10, fontWeight: '800'},
  powerValue: {fontWeight: '800'},
  windowOuter: {
    width: '100%',
    aspectRatio: 1,
    alignSelf: 'center',
    zIndex: 3,
  },
  windowBorder: {flex: 1, padding: 3, borderRadius: 10},
  windowInner: {
    flex: 1,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#0A0A0C',
  },
  photo: {width: '100%', height: '100%'},
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1A22',
  },
  photoFallbackEmoji: {fontSize: 42},
  bottomBand: {marginTop: 'auto', paddingTop: 8, gap: 4},
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  meta: {fontWeight: '700', letterSpacing: 0.3, flexShrink: 1},
  flavor: {
    fontStyle: 'italic',
    fontWeight: '500',
    opacity: 0.9,
    lineHeight: 14,
  },
  originalToggle: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});

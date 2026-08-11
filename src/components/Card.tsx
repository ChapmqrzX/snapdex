import React, {useEffect} from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {Pressable} from 'react-native-gesture-handler';
import {
  animation,
  borderRadius,
  cardMetrics,
  colors,
  shadows,
  spacing,
  typography,
} from '../theme';
import type {CatCard, Rarity} from '../types';

interface CardProps {
  card: CatCard;
  onPress?: () => void;
  selected?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const RARITY_UI: Record<
  Rarity,
  {bg: string; text: string; border: string; glow: string; label: string}
> = {
  common: {
    bg: colors.rarity.commonBg,
    text: colors.rarity.commonText,
    border: colors.rarity.commonBorder,
    glow: colors.rarity.common,
    label: 'Common',
  },
  rare: {
    bg: colors.rarity.rareBg,
    text: colors.rarity.rareText,
    border: colors.rarity.rareBorder,
    glow: colors.rarity.rare,
    label: 'Rare',
  },
  epic: {
    bg: colors.rarity.epicBg,
    text: colors.rarity.epicText,
    border: colors.rarity.epicBorder,
    glow: colors.rarity.epic,
    label: 'Epic',
  },
  legendary: {
    bg: colors.rarity.legendaryBg,
    text: colors.rarity.legendaryText,
    border: colors.rarity.legendaryBorder,
    glow: colors.rarity.legendary,
    label: 'Legendary',
  },
  iconic: {
    bg: colors.rarity.iconicBg,
    text: colors.rarity.iconicText,
    border: colors.rarity.iconicBorder,
    glow: colors.rarity.iconic,
    label: 'Iconic',
  },
};

/** Level frames: Bronze → Iron → Gold → Diamond → Obsidian */
const LEVEL_FRAMES: Record<
  number,
  {
    colors: readonly [string, string, ...string[]];
    width: number;
    glow?: string;
    animate: boolean;
    crest?: string;
  }
> = {
  1: {
    // Bronze
    colors: ['#8B5A2B', '#CD7F32', '#F0C27A', '#A66B2B', '#CD7F32'],
    width: 3,
    glow: '#CD7F32',
    animate: false,
  },
  2: {
    // Iron — classy steel
    colors: ['#3A3D42', '#8E949B', '#E8EAED', '#5C6168', '#A8ADB4'],
    width: 3,
    glow: '#8E949B',
    animate: false,
  },
  3: {
    // Gold — premium
    colors: ['#8B6914', '#DAA520', '#FFE566', '#B8860B', '#FFD700', '#FFF3B0'],
    width: 4,
    glow: '#FFD700',
    animate: true,
    crest: '✦',
  },
  4: {
    // Diamond — luxury crystal
    colors: ['#7EC8E3', '#E8F7FF', '#FFFFFF', '#A5D8FF', '#D4F1FF', '#5BB8D9'],
    width: 4,
    glow: '#A5D8FF',
    animate: true,
    crest: '◇',
  },
  5: {
    // Obsidian + purple luminous veins
    colors: ['#050508', '#1A0A24', '#2B1038', '#0A0A0C', '#3D1654'],
    width: 5,
    glow: '#C77DFF',
    animate: true,
    crest: '♛',
  },
};

function frameForLevel(level: number) {
  return LEVEL_FRAMES[Math.min(Math.max(level, 1), 5)] ?? LEVEL_FRAMES[1];
}

export function Card({card, onPress, selected, compact, style}: CardProps) {
  const scale = useSharedValue(1);
  const pulse = useSharedValue(0);
  const shine = useSharedValue(0);
  const vein = useSharedValue(0);
  const ui = RARITY_UI[card.rarity] ?? RARITY_UI.common;
  const frame = frameForLevel(card.level);
  const isObsidian = card.level >= 5;

  useEffect(() => {
    if (!frame.animate) {
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, {
        duration: animation.glowDuration,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
    shine.value = withRepeat(
      withTiming(1, {duration: isObsidian ? 2400 : 3200, easing: Easing.linear}),
      -1,
      false,
    );
    if (isObsidian) {
      vein.value = withRepeat(
        withTiming(1, {duration: 2800, easing: Easing.inOut(Easing.sin)}),
        -1,
        true,
      );
    }
  }, [frame.animate, isObsidian, pulse, shine, vein]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const glowStyle = useAnimatedStyle(() => {
    if (!frame.animate) {
      return {};
    }
    return {
      shadowOpacity: interpolate(pulse.value, [0, 1], [0.3, 0.85]),
    };
  });

  const shineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shine.value, [0, 0.5, 1], [0.08, 0.45, 0.08]),
    transform: [{translateX: interpolate(shine.value, [0, 1], [-40, 40])}],
  }));

  const veinStyle = useAnimatedStyle(() => ({
    opacity: interpolate(vein.value, [0, 1], [0.35, 0.95]),
  }));

  return (
    <Animated.View
      style={[
        styles.outer,
        compact && styles.compact,
        frame.glow ? shadows.glow(frame.glow) : null,
        glowStyle,
        selected && styles.selected,
        animatedStyle,
        style,
      ]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(animation.pressScale, animation.spring);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, animation.spring);
        }}
        disabled={!onPress}
        style={styles.pressable}>
        <LinearGradient
          colors={[...frame.colors]}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={[styles.framePad, {padding: frame.width}]}>
          {isObsidian ? (
            <Animated.View pointerEvents="none" style={[styles.obsidianVeins, veinStyle]}>
              <LinearGradient
                colors={[
                  'transparent',
                  'rgba(199,125,255,0.95)',
                  'transparent',
                  'rgba(157,78,221,0.85)',
                  'transparent',
                ]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          ) : null}
          <CardBody
            card={card}
            ui={ui}
            shineStyle={shineStyle}
            showShine={frame.animate}
            crest={frame.crest}
            isObsidian={isObsidian}
          />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

function CardBody({
  card,
  ui,
  shineStyle,
  showShine,
  crest,
  isObsidian,
}: {
  card: CatCard;
  ui: (typeof RARITY_UI)[Rarity];
  shineStyle: object;
  showShine: boolean;
  crest?: string;
  isObsidian: boolean;
}) {
  return (
    <View style={[styles.inner, isObsidian && styles.innerObsidian]}>
      {showShine ? (
        <Animated.View pointerEvents="none" style={[styles.shine, shineStyle]} />
      ) : null}
      <View style={[styles.badge, {backgroundColor: ui.bg, borderColor: ui.border}]}>
        <Text style={[styles.badgeText, {color: ui.text}]}>{ui.label}</Text>
      </View>
      {crest ? (
        <View style={[styles.crest, isObsidian && styles.crestObsidian]}>
          <Text style={styles.crestText}>{crest}</Text>
        </View>
      ) : null}
      <View style={styles.art}>
        {card.imageUri ? (
          <Image source={{uri: card.imageUri}} style={styles.image} />
        ) : (
          <LinearGradient
            colors={[...colors.gradients.softLavender]}
            style={styles.emojiWrap}>
            <Text style={styles.emoji}>{card.emoji}</Text>
          </LinearGradient>
        )}
      </View>
      <View style={[styles.meta, isObsidian && styles.metaObsidian]}>
        <Text
          style={[styles.name, isObsidian && styles.nameObsidian]}
          numberOfLines={1}>
          {card.name}
        </Text>
        {!!card.locationLabel && (
          <Text
            style={[styles.desc, isObsidian && styles.descObsidian]}
            numberOfLines={2}>
            {card.locationLabel}
          </Text>
        )}
        <Text style={[styles.code, {color: isObsidian ? '#C77DFF' : ui.glow}]}>
          Lvl {card.level} · #
          {card.id.replace(/\D/g, '').slice(-3).padStart(3, '0') || '000'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    aspectRatio: cardMetrics.aspectRatio,
    borderRadius: cardMetrics.borderRadius,
    backgroundColor: colors.glass,
    overflow: 'hidden',
  },
  compact: {maxWidth: 160},
  selected: {
    borderWidth: 2,
    borderColor: colors.secondaryContainer,
  },
  pressable: {flex: 1},
  framePad: {
    flex: 1,
    borderRadius: cardMetrics.borderRadius,
    overflow: 'hidden',
  },
  obsidianVeins: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
  },
  inner: {
    flex: 1,
    backgroundColor: colors.surfaceLowest,
    borderRadius: cardMetrics.borderRadius - 3,
    overflow: 'hidden',
  },
  innerObsidian: {
    backgroundColor: '#12081A',
    borderWidth: 1,
    borderColor: 'rgba(199,125,255,0.45)',
  },
  shine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 36,
    backgroundColor: 'rgba(255,255,255,0.55)',
    zIndex: 1,
  },
  badge: {
    position: 'absolute',
    top: spacing.xs + 2,
    right: spacing.xs + 2,
    zIndex: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
  },
  crest: {
    position: 'absolute',
    top: spacing.xs + 2,
    left: spacing.xs + 2,
    zIndex: 2,
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestObsidian: {
    backgroundColor: 'rgba(199,125,255,0.35)',
    borderWidth: 1,
    borderColor: '#C77DFF',
  },
  crestText: {fontSize: 14},
  art: {
    height: '58%',
    backgroundColor: colors.surfaceHigh,
  },
  image: {width: '100%', height: '100%'},
  emojiWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {fontSize: 48},
  meta: {
    flex: 1,
    padding: spacing.sm,
    justifyContent: 'space-between',
  },
  metaObsidian: {
    backgroundColor: 'rgba(18,8,26,0.95)',
  },
  name: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  nameObsidian: {color: '#F5E6FF'},
  desc: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    lineHeight: typography.size.xs * typography.lineHeight.relaxed,
  },
  descObsidian: {color: 'rgba(245,230,255,0.7)'},
  code: {
    marginTop: spacing.xs,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
});

export default Card;

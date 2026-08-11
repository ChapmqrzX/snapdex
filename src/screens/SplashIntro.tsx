import React, {useEffect} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors, typography} from '../theme';

const BG = colors.primaryContainer; // coral — SnapDex brand
const WHITE = '#FFFFFF';
const PIN_ACCENT = colors.primary;

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

type Props = {
  onFinish: () => void;
};

function BurstDot({
  angle,
  progress,
}: {
  angle: number;
  progress: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const rad = (angle * Math.PI) / 180;
    const dist = 28 + progress.value * 72;
    return {
      opacity: Math.max(0, 1 - progress.value),
      transform: [
        {translateX: Math.cos(rad) * dist},
        {translateY: Math.sin(rad) * dist},
        {scale: 0.5 + progress.value * 0.9},
      ],
    };
  });

  return <Animated.View style={[styles.burstDot, style]} />;
}

function BurstRing({
  progress,
  delayScale,
}: {
  progress: SharedValue<number>;
  delayScale: number;
}) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(
      1,
      Math.max(0, (progress.value - delayScale) / Math.max(0.001, 1 - delayScale)),
    );
    return {
      opacity: (1 - t) * 0.55,
      transform: [{scale: 0.35 + t * 2.1}],
    };
  });

  return <Animated.View style={[styles.burstRing, style]} />;
}

export function SplashIntro({onFinish}: Props) {
  const insets = useSafeAreaInsets();
  const pinScale = useSharedValue(0);
  const pinOpacity = useSharedValue(0);
  const pinY = useSharedValue(-36);
  const burst = useSharedValue(0);
  const brandOpacity = useSharedValue(0);
  const brandY = useSharedValue(18);
  const screenOpacity = useSharedValue(1);

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    let finished = false;
    const done = () => {
      if (finished) {
        return;
      }
      finished = true;
      onFinish();
    };

    pinOpacity.value = withTiming(1, {duration: 220, easing: ease});
    pinScale.value = withTiming(1, {duration: 480, easing: ease});
    pinY.value = withTiming(0, {duration: 480, easing: ease});

    burst.value = withDelay(
      280,
      withTiming(1, {duration: 720, easing: Easing.out(Easing.quad)}),
    );

    brandOpacity.value = withDelay(
      520,
      withTiming(1, {duration: 420, easing: ease}),
    );
    brandY.value = withDelay(
      520,
      withTiming(0, {duration: 420, easing: ease}),
    );

    screenOpacity.value = withDelay(
      1650,
      withTiming(0, {duration: 380, easing: Easing.inOut(Easing.quad)}, animDone => {
        if (animDone) {
          runOnJS(done)();
        }
      }),
    );

    // Android / Reanimated: animation callback can fail — always dismiss splash
    const failSafe = setTimeout(done, 2800);
    return () => clearTimeout(failSafe);
  }, [
    burst,
    brandOpacity,
    brandY,
    onFinish,
    pinOpacity,
    pinScale,
    pinY,
    screenOpacity,
  ]);

  const screenStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  const pinStyle = useAnimatedStyle(() => ({
    opacity: pinOpacity.value,
    transform: [{translateY: pinY.value}, {scale: pinScale.value}],
  }));

  const brandStyle = useAnimatedStyle(() => ({
    opacity: brandOpacity.value,
    transform: [{translateY: brandY.value}],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.root, screenStyle]}>
      <View style={styles.center}>
        <View style={styles.burstLayer}>
          <BurstRing progress={burst} delayScale={0} />
          <BurstRing progress={burst} delayScale={0.18} />
          {BURST_ANGLES.map(angle => (
            <BurstDot key={angle} angle={angle} progress={burst} />
          ))}
        </View>

        <Animated.View style={[styles.pinWrap, pinStyle]}>
          <View style={styles.pinBody}>
            <View style={styles.pinInner} />
          </View>
          <View style={styles.pinTip} />
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.brandWrap,
          brandStyle,
          {bottom: Math.max(insets.bottom, 24) + 36},
        ]}>
        <Text style={styles.brand}>snapdex</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BG,
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2.5,
    borderColor: WHITE,
  },
  burstDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: WHITE,
  },
  pinWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBody: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  pinInner: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: PIN_ACCENT,
  },
  pinTip: {
    width: 0,
    height: 0,
    marginTop: -10,
    borderLeftWidth: 18,
    borderRightWidth: 18,
    borderTopWidth: 28,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: WHITE,
    zIndex: 1,
  },
  brandWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  brand: {
    color: WHITE,
    fontSize: 34,
    fontWeight: typography.weight.extrabold,
    letterSpacing: -0.5,
    textTransform: 'lowercase',
  },
});

export default SplashIntro;

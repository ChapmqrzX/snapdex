import React, {memo, useEffect} from 'react';
import {StyleSheet} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export interface HoloOverlayProps {
  active?: boolean;
}

function HoloOverlayComponent({active = true}: HoloOverlayProps) {
  const tilt = useSharedValue(0.35);

  useEffect(() => {
    if (!active) {
      return;
    }
    tilt.value = withTiming(0.65, {duration: 2400});
  }, [active, tilt]);

  const pan = Gesture.Pan().onUpdate(e => {
    'worklet';
    const nx = Math.min(1, Math.max(0, (e.x % 280) / 280));
    tilt.value = nx;
  });

  const style = useAnimatedStyle(() => {
    const c0 = interpolateColor(
      tilt.value,
      [0, 0.5, 1],
      ['#FF6B6B66', '#7CF6EC55', '#B28CFF66'],
    );
    return {
      opacity: 0.35 + tilt.value * 0.35,
      backgroundColor: c0,
    };
  });

  const bandStyle = useAnimatedStyle(() => ({
    transform: [{translateX: -40 + tilt.value * 120}, {skewX: '-16deg'}],
    opacity: 0.45 + tilt.value * 0.35,
  }));

  if (!active) {
    return null;
  }

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, style]}>
        <Animated.View style={[styles.band, bandStyle]}>
          <LinearGradient
            colors={['#FF6B6B00', '#FBE36A88', '#7CF6EC66', '#B28CFF55', '#FF8AD444', '#FF6B6B00']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <LinearGradient
          colors={['#8EF0FF00', '#FF8AD488', '#FFD98A66', '#7DFFD055', '#9EC2FF44', '#8EF0FF00']}
          start={{x: 1, y: 0}}
          end={{x: 0, y: 1}}
          style={[StyleSheet.absoluteFill, {opacity: 0.55}]}
          pointerEvents="none"
        />
      </Animated.View>
    </GestureDetector>
  );
}

export const HoloOverlay = memo(HoloOverlayComponent);
export default HoloOverlay;

const styles = StyleSheet.create({
  wrap: {borderRadius: 8, overflow: 'hidden'},
  band: {
    position: 'absolute',
    top: '-20%',
    bottom: '-20%',
    width: '40%',
  },
});

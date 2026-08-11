import React, {memo, useId} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import {colors, typography} from '../../theme';

export interface CardBackProps {
  width: number;
  height: number;
}

function CardBackComponent({width, height}: CardBackProps) {
  const gid = useId().replace(/:/g, '');
  const pad = 10;

  return (
    <View style={[styles.root, {width, height}]}>
      <LinearGradient
        colors={['#1A0A0C', '#3D1216', '#0E0A12']}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.inner, {margin: pad}]}>
        <Svg width={width - pad * 2} height={height - pad * 2}>
          <Defs>
            <SvgLinearGradient id={`${gid}-ring`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={colors.primaryContainer} />
              <Stop offset="0.5" stopColor={colors.secondaryContainer} />
              <Stop offset="1" stopColor={colors.tertiaryFixed} />
            </SvgLinearGradient>
          </Defs>
          <Circle
            cx={(width - pad * 2) / 2}
            cy={(height - pad * 2) * 0.42}
            r={Math.min(width, height) * 0.18}
            fill="none"
            stroke={`url(#${gid}-ring)`}
            strokeWidth={4}
          />
          <Path
            d={hexPath(
              (width - pad * 2) / 2,
              (height - pad * 2) * 0.42,
              Math.min(width, height) * 0.1,
            )}
            fill={`url(#${gid}-ring)`}
            opacity={0.9}
          />
        </Svg>
        <View style={styles.labelWrap} pointerEvents="none">
          <Text style={styles.brand}>SnapDex</Text>
          <Text style={styles.sub}>UNCHARTTED MEMORIES</Text>
        </View>
      </View>
    </View>
  );
}

function hexPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    pts.push(
      `${i === 0 ? 'M' : 'L'}${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`,
    );
  }
  return `${pts.join(' ')} Z`;
}

export const CardBack = memo(CardBackComponent);
export default CardBack;

const styles = StyleSheet.create({
  root: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,107,107,0.45)',
  },
  inner: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  labelWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '18%',
    alignItems: 'center',
  },
  brand: {
    color: colors.surfaceLowest,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.extrabold,
    letterSpacing: 2,
  },
  sub: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 9,
    fontWeight: typography.weight.semibold,
    letterSpacing: 2.4,
  },
});

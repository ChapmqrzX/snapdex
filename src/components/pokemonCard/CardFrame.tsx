import React, {memo, useId} from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import type {Rarity} from '../../theme';
import {getCardRarity} from '../../theme/cardRarity';

export interface CardFrameProps {
  width: number;
  height: number;
  rarity: Rarity;
  radius?: number;
  borderWidth?: number;
}

function CardFrameComponent({
  width,
  height,
  rarity,
  radius = 14,
  borderWidth = 8,
}: CardFrameProps) {
  const visual = getCardRarity(rarity);
  const gid = useId().replace(/:/g, '');
  const frameId = `${gid}-frame`;
  const bodyId = `${gid}-body`;
  const stops =
    visual.frameLocations ??
    visual.frameColors.map((_, i, a) => i / Math.max(1, a.length - 1));
  const bodyStops =
    visual.bodyLocations ??
    visual.bodyColors.map((_, i, a) => i / Math.max(1, a.length - 1));
  const inset = borderWidth;

  return (
    <View style={[styles.root, {width, height}]} pointerEvents="none">
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinearGradient id={frameId} x1="0" y1="0" x2="1" y2="1">
            {visual.frameColors.map((c, i) => (
              <Stop key={`f-${i}`} offset={stops[i]} stopColor={c} />
            ))}
          </SvgLinearGradient>
          <SvgLinearGradient id={bodyId} x1="0.5" y1="0" x2="0.5" y2="1">
            {visual.bodyColors.map((c, i) => (
              <Stop key={`b-${i}`} offset={bodyStops[i]} stopColor={c} />
            ))}
          </SvgLinearGradient>
        </Defs>
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          rx={radius}
          ry={radius}
          fill={`url(#${frameId})`}
        />
        <Rect
          x={inset}
          y={inset}
          width={width - inset * 2}
          height={height - inset * 2}
          rx={Math.max(4, radius - 4)}
          ry={Math.max(4, radius - 4)}
          fill={`url(#${bodyId})`}
        />
        <Rect
          x={inset + 2}
          y={inset + 2}
          width={width - (inset + 2) * 2}
          height={height - (inset + 2) * 2}
          rx={Math.max(2, radius - 6)}
          ry={Math.max(2, radius - 6)}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth={1}
        />
      </Svg>
      {visual.crystals ? <CrystalBurst width={width} height={height} /> : null}
    </View>
  );
}

function CrystalBurst({width, height}: {width: number; height: number}) {
  const gid = useId().replace(/:/g, '');
  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none">
      <Defs>
        <SvgLinearGradient id={`${gid}-c`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF6CF" />
          <Stop offset="0.5" stopColor="#C9962F" />
          <Stop offset="1" stopColor="#7A5A10" />
        </SvgLinearGradient>
      </Defs>
      <Path
        d={`M${width * 0.92} ${height * 0.18} L${width * 1.06} ${height * 0.28} L${width * 0.94} ${height * 0.42} Z`}
        fill={`url(#${gid}-c)`}
        opacity={0.95}
      />
      <Path
        d={`M${width * 0.88} ${height * 0.48} L${width * 1.08} ${height * 0.55} L${width * 0.9} ${height * 0.68} Z`}
        fill={`url(#${gid}-c)`}
        opacity={0.85}
      />
      <Path
        d={`M${-width * 0.04} ${height * 0.62} L${width * 0.1} ${height * 0.7} L${width * 0.02} ${height * 0.82} Z`}
        fill={`url(#${gid}-c)`}
        opacity={0.8}
      />
    </Svg>
  );
}

export const CardFrame = memo(CardFrameComponent);
export default CardFrame;

const styles = StyleSheet.create({
  root: {position: 'absolute', overflow: 'visible'},
});

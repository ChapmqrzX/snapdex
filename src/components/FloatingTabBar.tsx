import React, {useEffect} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {Pressable} from 'react-native-gesture-handler';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  animation,
  borderRadius,
  colors,
  shadows,
  spacing,
} from '../theme';

const TAB_META: Record<
  string,
  {icon: string; center?: boolean; color?: string}
> = {
  Map: {icon: '🌐', color: colors.secondaryContainer},
  Collection: {icon: '🃏', color: '#B17FF8'},
  Camera: {icon: '📷', center: true},
  Upgrade: {icon: '🔧', color: colors.tertiaryFixed},
  Settings: {icon: '⚙️', color: colors.surfaceVariant},
};

const tabSpring = {damping: 16, stiffness: 260, mass: 0.55};

function TabItem({
  routeName,
  focused,
  onPress,
}: {
  routeName: string;
  focused: boolean;
  onPress: () => void;
}) {
  const meta = TAB_META[routeName] ?? {icon: '•'};
  const scale = useSharedValue(1);
  const focus = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    focus.value = withSpring(focused ? 1 : 0, tabSpring);
  }, [focused, focus]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {scale: scale.value * (1 + focus.value * (meta.center ? 0.04 : 0.08))},
    ],
    opacity: 0.55 + focus.value * 0.45,
  }));

  if (meta.center) {
    return (
      <Animated.View style={[styles.centerWrap, animatedStyle]}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            scale.value = withSpring(animation.pressScale, tabSpring);
          }}
          onPressOut={() => {
            scale.value = withSpring(1, tabSpring);
          }}>
          <View style={[styles.centerButton, shadows.button]}>
            <Text style={styles.centerIcon}>{meta.icon}</Text>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.item, animatedStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(animation.pressScale, tabSpring);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, tabSpring);
        }}
        style={[styles.itemPressable, focused && styles.itemFocused]}>
        <Text style={styles.icon}>{meta.icon}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function FloatingTabBar({state, navigation}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={styles.absolute}>
      <View
        style={[
          styles.bar,
          shadows.lg,
          {marginBottom: Math.max(insets.bottom, spacing.sm) + 4},
        ]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          return (
            <TabItem
              key={route.key}
              routeName={route.name}
              focused={focused}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    marginHorizontal: spacing.lg,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.glass,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.glassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    alignItems: 'center',
  },
  itemPressable: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemFocused: {
    backgroundColor: colors.primaryContainer,
  },
  icon: {
    fontSize: 24,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    marginTop: -28,
  },
  centerButton: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryContainer,
    borderWidth: 4,
    borderColor: colors.surfaceLowest,
  },
  centerIcon: {
    fontSize: 28,
  },
});

export default FloatingTabBar;

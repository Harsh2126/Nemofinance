import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../utils/theme';

const INNER_STYLE_KEYS = new Set([
  'flexDirection',
  'alignItems',
  'alignContent',
  'justifyContent',
  'flexWrap',
  'gap',
  'rowGap',
  'columnGap',
  'padding',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingHorizontal',
  'paddingVertical',
  'paddingStart',
  'paddingEnd',
]);

const GradientCard = ({
  children,
  style,
  contentStyle,
  onPress,
  colors = [COLORS.surface, COLORS.surface],
  ...props
}) => {
  const flat = StyleSheet.flatten(style) || {};
  const outerStyle = {};
  const innerStyle = {};

  for (const key of Object.keys(flat)) {
    if (INNER_STYLE_KEYS.has(key)) {
      innerStyle[key] = flat[key];
    } else {
      outerStyle[key] = flat[key];
    }
  }

  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper onPress={onPress} activeOpacity={0.85} style={[styles.wrapper, outerStyle]} {...props}>
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, innerStyle, contentStyle]}
      >
        {children}
      </LinearGradient>
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  gradient: { padding: SPACING.md },
});

export default GradientCard;

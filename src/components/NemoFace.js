import React, { useEffect, useRef } from 'react';
import { View, Image, Animated, StyleSheet } from 'react-native';
import { COLORS, SHADOWS } from '../utils/theme';

const NEMO_WAVE = require('../../assets/nemo-wave.jpg');
const NEMO_JAR = require('../../assets/nemo-jar.jpg');

const NemoFace = ({ expression = 'happy', variant, size = 120, animate = true, style }) => {
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!animate) {
      bounceAnim.setValue(0);
      scaleAnim.setValue(1);
      return;
    }

    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: -6, duration: 1500, useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    );

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.03, duration: 1500, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    );

    bounce.start();
    pulse.start();

    return () => {
      bounce.stop();
      pulse.stop();
    };
  }, [animate, bounceAnim, scaleAnim]);

  const resolvedVariant =
    variant || (expression === 'excited' || expression === 'savings' ? 'jar' : 'wave');
  const source = resolvedVariant === 'jar' ? NEMO_JAR : NEMO_WAVE;

  const ringPadding = Math.max(3, Math.round(size * 0.045));
  const outerSize = size + ringPadding * 2;

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        { transform: [{ translateY: bounceAnim }, { scale: scaleAnim }] },
      ]}
    >
      <View
        style={[
          styles.ring,
          {
            width: outerSize,
            height: outerSize,
            borderRadius: outerSize / 2,
            padding: ringPadding,
          },
        ]}
      >
        <Image
          source={source}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
          resizeMode="cover"
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...SHADOWS.soft,
  },
});

export default NemoFace;

import { Image } from 'expo-image';
import { Ref, useImperativeHandle, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, useWindowDimensions } from 'react-native';
import { Choice } from './storage';

export type SwipeHandle = { swipe: (choice: Choice) => void };

type Props = {
  uri: string;
  onSwiped: (choice: Choice) => void;
  ref?: Ref<SwipeHandle>;
};

export function SwipeCard({ uri, onSwiped, ref }: Props) {
  const { width } = useWindowDimensions();
  const position = useRef(new Animated.ValueXY()).current;
  const leaving = useRef(false);

  const fling = (choice: Choice) => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(position, {
      toValue: { x: (choice === 'keep' ? 1 : -1) * width * 1.5, y: 0 },
      duration: 200,
      useNativeDriver: false,
    }).start(() => onSwiped(choice));
  };

  const reset = () => {
    Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
  };

  const latest = useRef(fling);
  latest.current = fling;

  useImperativeHandle(ref, () => ({ swipe: (choice) => latest.current(choice) }), []);

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        if (!leaving.current) position.setValue({ x: g.dx, y: g.dy });
      },
      onPanResponderRelease: (_, g) => {
        const far = Math.abs(g.dx) > 110 || (Math.abs(g.vx) > 0.8 && Math.abs(g.dx) > 30);
        if (far) latest.current(g.dx > 0 ? 'keep' : 'delete');
        else reset();
      },
      onPanResponderTerminate: reset,
    })
  ).current;

  const rotate = position.x.interpolate({ inputRange: [-width, width], outputRange: ['-12deg', '12deg'] });
  const keepOpacity = position.x.interpolate({ inputRange: [0, 100], outputRange: [0, 1], extrapolate: 'clamp' });
  const deleteOpacity = position.x.interpolate({ inputRange: [-100, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[styles.card, { transform: [...position.getTranslateTransform(), { rotate }] }]}
    >
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
      <Animated.Text style={[styles.stamp, styles.keep, { opacity: keepOpacity }]}>KEEP</Animated.Text>
      <Animated.Text style={[styles.stamp, styles.delete, { opacity: deleteOpacity }]}>DELETE</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#1c1c1e',
    borderRadius: 20,
    overflow: 'hidden',
  },
  stamp: {
    position: 'absolute',
    top: 32,
    fontSize: 36,
    fontWeight: '900',
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  keep: { left: 24, color: '#32d74b', borderColor: '#32d74b', transform: [{ rotate: '-15deg' }] },
  delete: { right: 24, color: '#ff453a', borderColor: '#ff453a', transform: [{ rotate: '15deg' }] },
});

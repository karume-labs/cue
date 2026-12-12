import { cn } from '@/lib/utils';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import * as React from 'react';

const duration = 1000;

// The pulse is the only thing that moves. Colour, size and radius sit on a
// plain View: a Reanimated view can drop the className it is given, and every
// placeholder then came out with no shape at all.
const Skeleton: React.FC<
  React.ComponentProps<typeof View> & React.RefAttributes<View>
> = ({ className, style, ...props }) => {
  const sv = useSharedValue(1);

  React.useEffect(() => {
    sv.value = withRepeat(withTiming(0.6, { duration }), -1, true);
    return () => cancelAnimation(sv);
  }, [sv]);

  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: sv.value,
    }),
    [sv]
  );

  return (
    <Animated.View style={animatedStyle}>
      <View
        className={cn('bg-muted rounded-xl', className)}
        style={style}
        {...props}
      />
    </Animated.View>
  );
};

export { Skeleton };

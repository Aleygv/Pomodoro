import { StyleSheet, View } from 'react-native';

type CategoryDotProps = {
  color: string;
  size?: number;
};

export function CategoryDot({ color, size = 10 }: CategoryDotProps) {
  return (
    <View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: {
    // Slight glow keeps the dot visible on top of photos.
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';

interface ToastBannerProps {
  message: string | null;
}

export function ToastBanner({ message }: ToastBannerProps) {
  const { theme } = useTheme();
  if (!message) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      <View
        style={[
          styles.toast,
          {
            backgroundColor: theme.bgRaised,
            borderColor: theme.coral,
          },
        ]}
      >
        <Text style={[styles.text, { color: theme.text }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 84,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 999,
  },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.pill,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
  },
});

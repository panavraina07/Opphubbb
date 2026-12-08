import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';

interface HeaderBarProps {
  onOpenAdd: () => void;
  onOpenAlerts: () => void;
  onOpenProfile: () => void;
  hasActiveProfile: boolean;
}

export function HeaderBar({
  onOpenAdd,
  onOpenAlerts,
  onOpenProfile,
  hasActiveProfile,
}: HeaderBarProps) {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.bg,
          borderBottomColor: theme.border,
        },
      ]}
    >
      <View style={styles.logoWrap}>
        <View style={[styles.logoBadge, { backgroundColor: `${theme.coral}20` }]}>
          <FontAwesome5 name="graduation-cap" size={16} color={theme.coral} />
        </View>
        <Text style={[styles.logoText, { color: theme.text }]}>
          Opportunity<Text style={{ color: theme.coral, fontWeight: '800' }}>Hub</Text>
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: theme.coral }]}
          onPress={onOpenAdd}
          activeOpacity={0.85}
          accessibilityLabel="Post new opportunity"
        >
          <FontAwesome5 name="plus" size={11} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Add</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.iconBtn,
            {
              backgroundColor: hasActiveProfile ? `${theme.teal}22` : theme.bgAlt,
              borderColor: hasActiveProfile ? theme.teal : theme.border,
            },
          ]}
          onPress={onOpenProfile}
          activeOpacity={0.8}
          accessibilityLabel="Student profile and eligibility"
        >
          <FontAwesome5 name="user-graduate" size={13} color={theme.teal} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.iconBtn,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
          onPress={onOpenAlerts}
          activeOpacity={0.8}
          accessibilityLabel="Notification alerts"
        >
          <FontAwesome5 name="bell" size={13} color={theme.amber} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.iconBtn,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
          onPress={toggleTheme}
          activeOpacity={0.8}
          accessibilityLabel="Toggle dark or light theme"
        >
          <FontAwesome5
            name={isDark ? 'sun' : 'moon'}
            size={13}
            color={isDark ? theme.amber : theme.plum}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  logoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

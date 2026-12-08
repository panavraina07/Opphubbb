import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import { DataSource } from '../types/opportunity';

interface HeroBannerProps {
  totalCount: number;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  dataSource: DataSource;
  userName?: string;
  syncingLive: boolean;
  onSyncLive: () => void;
}

export function HeroBanner({
  totalCount, searchQuery, onSearchChange, dataSource, userName, syncingLive, onSyncLive,
}: HeroBannerProps) {
  const { theme } = useTheme();
  const sourceLabel =
    dataSource === 'supabase' ? 'Synced' : dataSource === 'remote' ? 'Live API' : 'Offline ready';

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={[`${theme.plum}20`, `${theme.coral}10`, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroCard, { backgroundColor: theme.bgAlt, borderColor: theme.border }]}
      >
        <View style={styles.topRow}>
          <View style={[styles.statusPill, { backgroundColor: `${theme.teal}18` }]}>
            <View style={[styles.statusDot, { backgroundColor: theme.teal }]} />
            <Text style={[styles.statusText, { color: theme.teal }]}>
              {totalCount} opportunities · {sourceLabel}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onSyncLive}
            disabled={syncingLive}
            style={[styles.refreshButton, {
              borderColor: theme.border,
              backgroundColor: theme.bgRaised,
              opacity: syncingLive ? 0.65 : 1,
            }]}
          >
            <FontAwesome5 name="sync-alt" size={11} color={theme.plum} />
            <Text style={[styles.refreshText, { color: theme.plum }]}>
              {syncingLive ? 'Refreshing' : 'Refresh'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.headline, { color: theme.text }]}>
          {userName ? `Welcome back, ${userName}` : 'Find your next opportunity'}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textDim }]}>
          Start with what is relevant to you, then explore when you want more.
        </Text>

        <View style={[styles.searchBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
          <FontAwesome5 name="search" size={14} color={theme.textDim} />
          <TextInput
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder="Search scholarships, internships, or organisations"
            placeholderTextColor={theme.textDim}
            style={[styles.searchInput, { color: theme.text }]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Clear search"
            >
              <FontAwesome5 name="times-circle" size={16} color={theme.textDim} />
            </TouchableOpacity>
          ) : null}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingTop: 14 },
  heroCard: { marginHorizontal: 16, padding: 18, borderRadius: RADII.lg, borderWidth: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 15 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 5, borderRadius: RADII.pill, flexShrink: 1 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  refreshButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderWidth: 1, borderRadius: RADII.pill },
  refreshText: { fontSize: 11.5, fontWeight: '800' },
  headline: { fontSize: 25, fontWeight: '800', lineHeight: 31, letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginBottom: 16 },
  searchBox: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, borderRadius: RADII.md, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
});

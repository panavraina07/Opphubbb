import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';

import { DataSource } from '../types/opportunity';

interface HeroBannerProps {
  totalCount: number;
  categoryCount: number;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  dataSource: DataSource;
  userName?: string;
  syncingLive: boolean;
  onSyncLive: () => void;
  onQuickFilter: (query: string) => void;
}

const QUICK_HIGHLIGHTS = [
  {
    title: 'SBI Asha Scholarship',
    sub: 'Up to ₹15 Lakh · 4 Sept',
    icon: 'award',
    query: 'SBI',
    colorKey: 'amber' as const,
  },
  {
    title: 'ISRO Hackathon 2026',
    sub: 'Space & AI challenges',
    icon: 'code',
    query: 'ISRO',
    colorKey: 'teal' as const,
  },
  {
    title: 'PM Internship 3.0',
    sub: '₹9,000/month · Govt. of India',
    icon: 'briefcase',
    query: 'PM Internship',
    colorKey: 'plum' as const,
  },
];

export function HeroBanner({
  totalCount,
  categoryCount,
  searchQuery,
  onSearchChange,
  dataSource,
  userName,
  syncingLive,
  onSyncLive,
  onQuickFilter,
}: HeroBannerProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={[`${theme.plum}22`, `${theme.coral}14`, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.bgAlt,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.eyebrowRow}>
          <View
            style={[
              styles.eyebrow,
              { backgroundColor: theme.bgRaised, borderColor: theme.border },
            ]}
          >
            <View style={[styles.pulseDot, { backgroundColor: theme.teal }]} />
            <Text style={[styles.eyebrowText, { color: theme.text }]}>
              {totalCount}+ live opportunities · 2026
            </Text>
          </View>

          <View style={styles.eyebrowActions}>
            <TouchableOpacity
              onPress={onSyncLive}
              disabled={syncingLive}
              activeOpacity={0.8}
              style={[
                styles.syncPill,
                {
                  backgroundColor: `${theme.plum}24`,
                  borderColor: `${theme.plum}55`,
                  opacity: syncingLive ? 0.65 : 1,
                },
              ]}
            >
              <FontAwesome5 name="sync-alt" size={10} color={theme.plum} />
              <Text style={[styles.sourceText, { color: theme.plum }]}>
                {syncingLive ? 'Scraping...' : 'Sync Live'}
              </Text>
            </TouchableOpacity>

            <View
              style={[
                styles.sourceBadge,
                {
                  backgroundColor:
                    dataSource === 'local' ? `${theme.amber}18` : `${theme.teal}20`,
                },
              ]}
            >
              <Text
                style={[
                  styles.sourceText,
                  { color: dataSource === 'local' ? theme.amber : theme.teal },
                ]}
              >
                {dataSource === 'supabase'
                  ? 'Supabase'
                  : dataSource === 'remote'
                  ? 'Live API'
                  : 'Offline Ready'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.headline, { color: theme.text }]}>
          {userName ? `Hi ${userName}, find your next ` : 'Find your next '}
          <Text style={{ color: theme.coral }}>opportunity</Text>
        </Text>

        <Text style={[styles.subtitle, { color: theme.textDim }]}>
          One curated hub for scholarships, internships, hackathons, workshops,
          competitions and government schemes.
        </Text>

        {/* Live Search Input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.bg, borderColor: theme.border },
          ]}
        >
          <FontAwesome5 name="search" size={14} color={theme.textDim} />
          <TextInput
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder="Search title, company, or tag (e.g. ISRO, SBI)..."
            placeholderTextColor={theme.textDim}
            style={[styles.searchInput, { color: theme.text }]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <FontAwesome5 name="times-circle" size={16} color={theme.textDim} />
            </TouchableOpacity>
          )}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.amber }]}>
              {totalCount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textDim }]}>
              Opportunities
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.teal }]}>
              {categoryCount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textDim }]}>
              Categories
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.plum }]}>2026</Text>
            <Text style={[styles.statLabel, { color: theme.textDim }]}>
              Active Refresh
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Featured Quick Cards (mirrors OppHubb hero-panel float cards) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.highlightsRow}
      >
        {QUICK_HIGHLIGHTS.map((item) => {
          const accent = theme[item.colorKey];
          return (
            <TouchableOpacity
              key={item.title}
              activeOpacity={0.85}
              onPress={() => onQuickFilter(item.query)}
              style={[
                styles.highlightCard,
                { backgroundColor: theme.bgAlt, borderColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.highlightIcon,
                  { backgroundColor: `${accent}20` },
                ]}
              >
                <FontAwesome5 name={item.icon} size={13} color={accent} />
              </View>
              <View style={styles.highlightTextWrap}>
                <Text
                  style={[styles.highlightTitle, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text
                  style={[styles.highlightSub, { color: theme.textDim }]}
                  numberOfLines={1}
                >
                  {item.sub}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: 14,
  },
  heroCard: {
    marginHorizontal: 16,
    padding: 18,
    borderRadius: RADII.lg,
    borderWidth: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  eyebrowText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  sourceBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  eyebrowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  sourceText: {
    fontSize: 11,
    fontWeight: '700',
  },
  headline: {
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 33,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 14,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11.5,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
  },
  highlightsRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 10,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    width: 220,
  },
  highlightIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightTextWrap: {
    flex: 1,
  },
  highlightTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  highlightSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
});

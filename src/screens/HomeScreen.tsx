import React, { useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CategoryTabs } from '../components/CategoryTabs';
import { HeroBanner } from '../components/HeroBanner';
import { OpportunityCard } from '../components/OpportunityCard';
import { CATEGORIES } from '../data/seedOpportunities';
import { ReminderMap } from '../services/notificationService';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import {
  CategoryFilter,
  DataSource,
  Opportunity,
  SortOption,
  StudentProfile,
} from '../types/opportunity';
import { sortByNearestDeadline } from '../utils/deadline';
import { EDUCATION_LEVELS, matchesStudentProfile } from '../utils/eligibility';

interface HomeScreenProps {
  opportunities: Opportunity[];
  savedIds: string[];
  reminders: ReminderMap;
  profile: StudentProfile;
  dataSource: DataSource;
  refreshing: boolean;
  syncingLive: boolean;
  onRefresh: () => void;
  onSyncLive: () => void;
  onToggleSave: (id: string) => void;
  onToggleReminder: (item: Opportunity) => void;
  onSelectOpportunity: (item: Opportunity) => void;
  onOpenProfile: () => void;
  onNotify: (msg: string) => void;
}

const SORT_OPTIONS: { key: SortOption; label: string; icon: string }[] = [
  { key: 'default', label: 'Featured', icon: 'star' },
  { key: 'deadline', label: 'Nearest Deadline', icon: 'clock' },
  { key: 'title', label: 'A–Z', icon: 'sort-alpha-down' },
];

export function HomeScreen({
  opportunities,
  savedIds,
  reminders,
  profile,
  dataSource,
  refreshing,
  syncingLive,
  onRefresh,
  onSyncLive,
  onToggleSave,
  onToggleReminder,
  onSelectOpportunity,
  onOpenProfile,
  onNotify,
}: HomeScreenProps) {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [matchProfileOnly, setMatchProfileOnly] = useState(false);

  const hasProfileFilters =
    profile.educationLevel !== 'all' ||
    profile.needBasedEligible ||
    profile.womenSchemesOnly;

  const profileBadgeLabel =
    EDUCATION_LEVELS.find((l) => l.key === profile.educationLevel)?.label ??
    'Profile';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = opportunities.filter((item) => {
      if (matchProfileOnly && !matchesStudentProfile(item, profile)) {
        return false;
      }
      if (!q) return true;
      return [item.title, item.organization, item.tag, item.details, item.eligibility]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(q));
    });

    if (sortBy === 'deadline') {
      list = sortByNearestDeadline(list);
    } else if (sortBy === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [opportunities, searchQuery, sortBy, matchProfileOnly, profile]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of CATEGORIES) {
      counts[cat.key] = 0;
    }
    for (const item of filtered) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [filtered]);

  const visibleSections = useMemo(() => {
    const targetCats =
      selectedCategory === 'all'
        ? CATEGORIES
        : CATEGORIES.filter((c) => c.key === selectedCategory);

    return targetCats.map((cat) => ({
      meta: cat,
      items: filtered.filter((item) => item.category === cat.key),
    }));
  }, [filtered, selectedCategory]);

  const handleToggleProfileFilter = () => {
    if (!hasProfileFilters && !matchProfileOnly) {
      onOpenProfile();
      return;
    }
    setMatchProfileOnly((prev) => !prev);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.coral}
          colors={[theme.coral]}
        />
      }
    >
      <HeroBanner
        totalCount={opportunities.length}
        categoryCount={CATEGORIES.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        dataSource={dataSource}
        userName={profile.name}
        syncingLive={syncingLive}
        onSyncLive={onSyncLive}
        onQuickFilter={(query) => {
          setSelectedCategory('all');
          setSearchQuery(query);
        }}
      />

      <CategoryTabs
        selected={selectedCategory}
        onSelect={setSelectedCategory}
        counts={categoryCounts}
      />

      {/* Sort & Eligibility Filter Controls */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.controlsRow}
      >
        <TouchableOpacity
          onPress={handleToggleProfileFilter}
          onLongPress={onOpenProfile}
          activeOpacity={0.85}
          style={[
            styles.controlChip,
            {
              backgroundColor: matchProfileOnly ? theme.teal : theme.bgAlt,
              borderColor: matchProfileOnly ? theme.teal : theme.border,
            },
          ]}
        >
          <FontAwesome5
            name="user-check"
            size={11}
            color={matchProfileOnly ? '#0B0718' : theme.teal}
          />
          <Text
            style={[
              styles.controlText,
              { color: matchProfileOnly ? '#0B0718' : theme.text },
            ]}
          >
            {hasProfileFilters
              ? `Eligible (${profileBadgeLabel})`
              : 'Set Eligibility'}
          </Text>
        </TouchableOpacity>

        {SORT_OPTIONS.map((opt) => {
          const active = sortBy === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              onPress={() => setSortBy(opt.key)}
              activeOpacity={0.85}
              style={[
                styles.controlChip,
                {
                  backgroundColor: active ? theme.plum : theme.bgAlt,
                  borderColor: active ? theme.plum : theme.border,
                },
              ]}
            >
              <FontAwesome5
                name={opt.icon}
                size={11}
                color={active ? '#FFFFFF' : theme.textDim}
              />
              <Text
                style={[
                  styles.controlText,
                  { color: active ? '#FFFFFF' : theme.text },
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.sectionsWrap}>
        {filtered.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.bgAlt, borderColor: theme.border },
            ]}
          >
            <FontAwesome5 name="search" size={24} color={theme.textDim} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No matching opportunities
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textDim }]}>
              Try clearing your search, switching categories, or relaxing your
              eligibility filter.
            </Text>
          </View>
        ) : sortBy === 'deadline' && selectedCategory === 'all' ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="clock" size={16} color={theme.coral} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Sorted by Nearest Deadline ({filtered.length})
              </Text>
            </View>
            <Text style={[styles.sectionDesc, { color: theme.textDim }]}>
              Upcoming deadlines appear first, followed by ongoing programs.
            </Text>
            {filtered.map((item) => (
              <OpportunityCard
                key={item.id}
                item={item}
                isSaved={savedIds.includes(item.id)}
                hasReminder={Boolean(reminders[item.id])}
                onToggleSave={onToggleSave}
                onToggleReminder={onToggleReminder}
                onPressCard={onSelectOpportunity}
                onNotify={onNotify}
              />
            ))}
          </View>
        ) : (
          visibleSections.map(({ meta, items }) => {
            if (selectedCategory === 'all' && items.length === 0) return null;
            const accent = theme.categories[meta.key];

            return (
              <View key={meta.key} style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View
                    style={[
                      styles.sectionNumBadge,
                      {
                        backgroundColor: `${accent}20`,
                        borderColor: `${accent}50`,
                      },
                    ]}
                  >
                    <Text style={[styles.sectionNum, { color: accent }]}>
                      {meta.sectionNumber}
                    </Text>
                  </View>
                  <FontAwesome5 name={meta.icon} size={16} color={accent} />
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {meta.pluralLabel}
                  </Text>
                </View>

                <Text style={[styles.sectionDesc, { color: theme.textDim }]}>
                  {meta.description}
                </Text>

                {items.length > 0 ? (
                  items.map((item) => (
                    <OpportunityCard
                      key={item.id}
                      item={item}
                      isSaved={savedIds.includes(item.id)}
                      hasReminder={Boolean(reminders[item.id])}
                      onToggleSave={onToggleSave}
                      onToggleReminder={onToggleReminder}
                      onPressCard={onSelectOpportunity}
                      onNotify={onNotify}
                    />
                  ))
                ) : (
                  <View
                    style={[
                      styles.emptyCatBox,
                      {
                        backgroundColor: theme.bgAlt,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.emptyDesc, { color: theme.textDim }]}>
                      No matching opportunities in {meta.pluralLabel}.
                    </Text>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>

      <Text style={[styles.footerText, { color: theme.textDim }]}>
        OpportunityHub · Built for students · iOS & Android
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 28,
  },
  controlsRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  controlChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  controlText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionsWrap: {
    paddingHorizontal: 16,
  },
  section: {
    marginTop: 10,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 6,
  },
  sectionNumBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  sectionNum: {
    fontSize: 12,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  emptyBox: {
    alignItems: 'center',
    padding: 28,
    borderRadius: RADII.lg,
    borderWidth: 1,
    gap: 8,
    marginTop: 12,
  },
  emptyCatBox: {
    padding: 18,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 14,
  },
});

import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CategoryTabs } from '../components/CategoryTabs';
import { HeroBanner } from '../components/HeroBanner';
import { OpportunityCard } from '../components/OpportunityCard';
import { CATEGORIES } from '../data/seedOpportunities';
import { ReminderMap } from '../services/notificationService';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import { CategoryFilter, DataSource, Opportunity, SortOption, StudentProfile } from '../types/opportunity';
import { getDeadlineInfo, sortByNearestDeadline } from '../utils/deadline';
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

type FeedMode = 'overview' | 'all';

const SORT_OPTIONS: { key: SortOption; label: string; icon: string }[] = [
  { key: 'default', label: 'Featured', icon: 'star' },
  { key: 'deadline', label: 'Deadline', icon: 'clock' },
  { key: 'title', label: 'A–Z', icon: 'sort-alpha-down' },
];

export function HomeScreen(props: HomeScreenProps) {
  const {
    opportunities, savedIds, reminders, profile, dataSource, refreshing, syncingLive,
    onRefresh, onSyncLive, onToggleSave, onToggleReminder, onSelectOpportunity,
    onOpenProfile, onNotify,
  } = props;
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [matchProfileOnly, setMatchProfileOnly] = useState(false);
  const [feedMode, setFeedMode] = useState<FeedMode>('overview');

  const hasProfileFilters =
    profile.educationLevel !== 'all' || profile.needBasedEligible || profile.womenSchemesOnly;
  const profileBadgeLabel =
    EDUCATION_LEVELS.find((level) => level.key === profile.educationLevel)?.label ?? 'Profile';

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = opportunities.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (matchProfileOnly && !matchesStudentProfile(item, profile)) return false;
      if (!query) return true;
      return [item.title, item.organization, item.tag, item.details, item.eligibility]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query));
    });
    if (sortBy === 'deadline') list = sortByNearestDeadline(list);
    if (sortBy === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [opportunities, profile, searchQuery, selectedCategory, sortBy, matchProfileOnly]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    CATEGORIES.forEach((category) => { counts[category.key] = 0; });
    opportunities.forEach((item) => { counts[item.category] = (counts[item.category] ?? 0) + 1; });
    return counts;
  }, [opportunities]);

  const activeItems = useMemo(
    () => sortByNearestDeadline(filtered).filter((item) => getDeadlineInfo(item.deadline).urgency !== 'closed'),
    [filtered],
  );
  const closingSoon = useMemo(
    () => activeItems.filter((item) => getDeadlineInfo(item.deadline).daysLeft !== null).slice(0, 3),
    [activeItems],
  );
  const forYou = useMemo(() => {
    const items = hasProfileFilters
      ? activeItems.filter((item) => matchesStudentProfile(item, profile))
      : activeItems;
    return items.slice(0, 3);
  }, [activeItems, hasProfileFilters, profile]);

  const focused = feedMode === 'all' || Boolean(searchQuery) || selectedCategory !== 'all' || matchProfileOnly;
  const resultTitle = searchQuery
    ? `Results for “${searchQuery}”`
    : selectedCategory === 'all'
      ? 'All opportunities'
      : CATEGORIES.find((category) => category.key === selectedCategory)?.pluralLabel ?? 'Opportunities';

  const renderCard = (item: Opportunity) => (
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
  );

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMatchProfileOnly(false);
    setSortBy('default');
    setFeedMode('overview');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.coral} colors={[theme.coral]} />}
    >
      <HeroBanner
        totalCount={opportunities.length}
        searchQuery={searchQuery}
        onSearchChange={(text) => { setSearchQuery(text); if (text.trim()) setFeedMode('all'); }}
        dataSource={dataSource}
        userName={profile.name}
        syncingLive={syncingLive}
        onSyncLive={onSyncLive}
      />

      <Text style={[styles.browseLabel, { color: theme.textDim }]}>BROWSE BY CATEGORY</Text>
      <CategoryTabs
        selected={selectedCategory}
        counts={categoryCounts}
        onSelect={(category) => {
          setSelectedCategory(category);
          setFeedMode(category === 'all' ? 'overview' : 'all');
        }}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.controlsRow}>
        <TouchableOpacity
          onPress={() => {
            if (!hasProfileFilters && !matchProfileOnly) onOpenProfile();
            else { setMatchProfileOnly((current) => !current); setFeedMode('all'); }
          }}
          activeOpacity={0.85}
          style={[styles.controlChip, {
            backgroundColor: matchProfileOnly ? theme.teal : theme.bgAlt,
            borderColor: matchProfileOnly ? theme.teal : theme.border,
          }]}
        >
          <FontAwesome5 name="user-check" size={11} color={matchProfileOnly ? '#0B0718' : theme.teal} />
          <Text style={[styles.controlText, { color: matchProfileOnly ? '#0B0718' : theme.text }]}>
            {hasProfileFilters ? `For ${profileBadgeLabel}` : 'Set eligibility'}
          </Text>
        </TouchableOpacity>
        {SORT_OPTIONS.map((option) => {
          const active = sortBy === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              onPress={() => { setSortBy(option.key); setFeedMode('all'); }}
              activeOpacity={0.85}
              style={[styles.controlChip, {
                backgroundColor: active ? theme.plum : theme.bgAlt,
                borderColor: active ? theme.plum : theme.border,
              }]}
            >
              <FontAwesome5 name={option.icon} size={11} color={active ? '#FFFFFF' : theme.textDim} />
              <Text style={[styles.controlText, { color: active ? '#FFFFFF' : theme.text }]}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.sectionsWrap}>
        {focused ? (
          <>
            <SectionTitle title={resultTitle} count={filtered.length} icon="layer-group" accent={theme.coral} />
            {filtered.length > 0 ? filtered.map(renderCard) : <EmptyState onClear={clearFilters} />}
          </>
        ) : (
          <>
            <CuratedSection
              title={hasProfileFilters ? 'Picked for you' : 'Discover opportunities'}
              subtitle={hasProfileFilters ? 'Matches your saved eligibility profile.' : 'A short, useful starting point—no endless scrolling.'}
              icon="user-check"
              accent={theme.teal}
              items={forYou}
              onViewAll={() => setFeedMode('all')}
              renderCard={renderCard}
            />
            <CuratedSection
              title="Closing soon"
              subtitle="Prioritise these before their deadlines pass."
              icon="clock"
              accent={theme.coral}
              items={closingSoon}
              onViewAll={() => { setSortBy('deadline'); setFeedMode('all'); }}
              renderCard={renderCard}
            />
          </>
        )}
      </View>
      <Text style={[styles.footerText, { color: theme.textDim }]}>OpportunityHub · Built for students</Text>
    </ScrollView>
  );
}

function SectionTitle({ title, count, icon, accent }: { title: string; count?: number; icon: string; accent: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIcon, { backgroundColor: `${accent}1D` }]}>
        <FontAwesome5 name={icon} size={13} color={accent} />
      </View>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}{count === undefined ? '' : ` (${count})`}</Text>
    </View>
  );
}

function CuratedSection({
  title, subtitle, icon, accent, items, onViewAll, renderCard,
}: {
  title: string;
  subtitle: string;
  icon: string;
  accent: string;
  items: Opportunity[];
  onViewAll: () => void;
  renderCard: (item: Opportunity) => React.ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.curatedSection}>
      <View style={styles.curatedTopRow}>
        <SectionTitle title={title} icon={icon} accent={accent} />
        <TouchableOpacity onPress={onViewAll} style={styles.viewAllButton} accessibilityLabel={`View all ${title}`}>
          <Text style={[styles.viewAllText, { color: accent }]}>View all</Text>
          <FontAwesome5 name="arrow-right" size={10} color={accent} />
        </TouchableOpacity>
      </View>
      <Text style={[styles.sectionSubtitle, { color: theme.textDim }]}>{subtitle}</Text>
      {items.length > 0 ? items.map(renderCard) : (
        <Text style={[styles.noItemsText, { color: theme.textDim }]}>Nothing active here right now. Try another category.</Text>
      )}
    </View>
  );
}

function EmptyState({ onClear }: { onClear: () => void }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.emptyBox, { backgroundColor: theme.bgAlt, borderColor: theme.border }]}>
      <FontAwesome5 name="search" size={24} color={theme.textDim} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>No matching opportunities</Text>
      <TouchableOpacity onPress={onClear}><Text style={[styles.clearText, { color: theme.coral }]}>Clear filters</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 28 },
  browseLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1, marginTop: 17, marginHorizontal: 16 },
  controlsRow: { paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
  controlChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.pill, borderWidth: 1 },
  controlText: { fontSize: 12, fontWeight: '700' },
  sectionsWrap: { paddingHorizontal: 16, paddingTop: 4 },
  curatedSection: { marginTop: 18 },
  curatedTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 8 },
  sectionIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.25 },
  sectionSubtitle: { fontSize: 13, lineHeight: 18, marginBottom: 12 },
  viewAllButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8, paddingLeft: 10 },
  viewAllText: { fontSize: 12.5, fontWeight: '800' },
  noItemsText: { paddingVertical: 16, fontSize: 13, textAlign: 'center' },
  emptyBox: { alignItems: 'center', padding: 28, borderRadius: RADII.lg, borderWidth: 1, gap: 9, marginTop: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  clearText: { fontSize: 13, fontWeight: '800' },
  footerText: { textAlign: 'center', fontSize: 12, marginTop: 22 },
});

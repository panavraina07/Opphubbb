import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CATEGORIES } from '../data/seedOpportunities';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import { CategoryFilter } from '../types/opportunity';

interface CategoryTabsProps {
  selected: CategoryFilter;
  onSelect: (category: CategoryFilter) => void;
  counts: Record<string, number>;
}

export function CategoryTabs({ selected, onSelect, counts }: CategoryTabsProps) {
  const { theme } = useTheme();

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <TouchableOpacity
          onPress={() => onSelect('all')}
          activeOpacity={0.85}
          style={[
            styles.pill,
            {
              backgroundColor: selected === 'all' ? theme.coral : theme.bgAlt,
              borderColor: selected === 'all' ? theme.coral : theme.border,
            },
          ]}
        >
          <FontAwesome5
            name="layer-group"
            size={12}
            color={selected === 'all' ? '#FFFFFF' : theme.textDim}
          />
          <Text
            style={[
              styles.pillText,
              { color: selected === 'all' ? '#FFFFFF' : theme.text },
            ]}
          >
            All ({total})
          </Text>
        </TouchableOpacity>

        {CATEGORIES.map((cat) => {
          const active = selected === cat.key;
          const accent = theme.categories[cat.key];
          const count = counts[cat.key] ?? 0;

          return (
            <TouchableOpacity
              key={cat.key}
              onPress={() => onSelect(cat.key)}
              activeOpacity={0.85}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? accent : theme.bgAlt,
                  borderColor: active ? accent : theme.border,
                },
              ]}
            >
              <FontAwesome5
                name={cat.icon}
                size={12}
                color={active ? '#0B0718' : accent}
              />
              <Text
                style={[
                  styles.pillText,
                  { color: active ? '#0B0718' : theme.text },
                ]}
              >
                {cat.label} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

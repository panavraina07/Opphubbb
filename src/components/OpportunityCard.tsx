import React from 'react';
import {
  Linking,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import { Opportunity } from '../types/opportunity';
import { getDeadlineInfo } from '../utils/deadline';

interface OpportunityCardProps {
  item: Opportunity;
  isSaved: boolean;
  hasReminder: boolean;
  onToggleSave: (id: string) => void;
  onToggleReminder: (item: Opportunity) => void;
  onPressCard: (item: Opportunity) => void;
  onNotify: (msg: string) => void;
}

export function OpportunityCard({
  item,
  isSaved,
  hasReminder,
  onToggleSave,
  onToggleReminder,
  onPressCard,
  onNotify,
}: OpportunityCardProps) {
  const { theme } = useTheme();
  const accent = theme.categories[item.category] ?? theme.coral;
  const deadlineInfo = getDeadlineInfo(item.deadline);

  const urgencyColor =
    deadlineInfo.urgency === 'urgent'
      ? theme.coral
      : deadlineInfo.urgency === 'soon'
      ? theme.amber
      : deadlineInfo.urgency === 'upcoming' || deadlineInfo.urgency === 'ongoing'
      ? theme.teal
      : theme.textDim;

  const handleApply = async () => {
    try {
      const supported = await Linking.canOpenURL(item.apply_url);
      if (supported) {
        await Linking.openURL(item.apply_url);
      } else {
        onNotify('Invalid apply link');
      }
    } catch {
      onNotify('Could not open application link');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: item.title,
        message: `Check out this opportunity: ${item.title}\nApply here: ${item.apply_url}\nFound on OpportunityHub`,
      });
    } catch {
      onNotify('Unable to share right now');
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => onPressCard(item)}
      style={[
        styles.card,
        {
          backgroundColor: theme.bgAlt,
          borderColor: theme.border,
        },
      ]}
    >
      {/* Top Category Accent Stripe */}
      <View style={[styles.topStripe, { backgroundColor: accent }]} />

      <View style={styles.headerRow}>
        <View style={styles.badgesLeft}>
          <View style={[styles.tagPill, { backgroundColor: `${accent}22` }]}>
            <FontAwesome5 name="tag" size={10} color={accent} />
            <Text style={[styles.tagText, { color: accent }]}>{item.tag}</Text>
          </View>

          {item.deadline ? (
            <View
              style={[
                styles.countdownPill,
                {
                  backgroundColor: `${urgencyColor}1C`,
                  borderColor: `${urgencyColor}55`,
                },
              ]}
            >
              <FontAwesome5 name="clock" size={10} color={urgencyColor} />
              <Text style={[styles.countdownText, { color: urgencyColor }]}>
                {deadlineInfo.badgeText}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.headerIcons}>
          <TouchableOpacity
            onPress={() => onToggleReminder(item)}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            accessibilityLabel={
              hasReminder ? 'Cancel deadline reminder' : 'Set deadline reminder'
            }
          >
            <FontAwesome5
              name="bell"
              solid={hasReminder}
              size={15}
              color={hasReminder ? theme.amber : theme.textDim}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onToggleSave(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 10 }}
            accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save opportunity'}
          >
            <FontAwesome5
              name="bookmark"
              solid={isSaved}
              size={15}
              color={isSaved ? accent : theme.textDim}
            />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>

      <View style={styles.orgRow}>
        <FontAwesome5 name="building" size={12} color={accent} />
        <Text style={[styles.orgText, { color: theme.textDim }]}>
          {item.organization}
        </Text>
      </View>

      <View style={styles.detailsWrap}>
        {item.eligibility ? (
          <DetailRow
            icon="user-graduate"
            label="For"
            value={item.eligibility}
            accent={accent}
            textColor={theme.text}
          />
        ) : null}
        {item.amount ? (
          <DetailRow
            icon="trophy"
            label="Amount/Perk"
            value={item.amount}
            accent={accent}
            textColor={theme.text}
          />
        ) : null}
        {item.deadline ? (
          <DetailRow
            icon="calendar-alt"
            label="Deadline"
            value={item.deadline}
            accent={accent}
            textColor={theme.text}
          />
        ) : null}
        {item.details ? (
          <DetailRow
            icon="info-circle"
            value={item.details}
            accent={accent}
            textColor={theme.textDim}
          />
        ) : null}
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.applyBtn, { backgroundColor: accent }]}
          onPress={handleApply}
          activeOpacity={0.85}
        >
          <Text style={styles.applyText}>Apply now</Text>
          <FontAwesome5 name="arrow-right" size={12} color="#0B0718" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.shareBtn,
            { backgroundColor: theme.bgRaised, borderColor: theme.border },
          ]}
          onPress={handleShare}
          activeOpacity={0.8}
          accessibilityLabel="Share opportunity"
        >
          <FontAwesome5 name="share-alt" size={14} color={theme.text} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

function DetailRow({
  icon,
  label,
  value,
  accent,
  textColor,
}: {
  icon: string;
  label?: string;
  value: string;
  accent: string;
  textColor: string;
}) {
  return (
    <View style={styles.detailRow}>
      <FontAwesome5 name={icon} size={12} color={accent} style={styles.detailIcon} />
      <Text style={[styles.detailText, { color: textColor }]}>
        {label ? <Text style={styles.detailLabel}>{label}: </Text> : null}
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
    overflow: 'hidden',
  },
  topStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 12,
    gap: 8,
  },
  badgesLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  countdownText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 23,
    marginBottom: 6,
  },
  orgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 14,
  },
  orgText: {
    fontSize: 13,
    fontWeight: '500',
  },
  detailsWrap: {
    gap: 7,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailIcon: {
    width: 15,
    marginTop: 3,
  },
  detailText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
  detailLabel: {
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  applyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: RADII.sm,
  },
  applyText: {
    color: '#0B0718',
    fontSize: 14,
    fontWeight: '800',
  },
  shareBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React from 'react';
import {
  Linking,
  Modal,
  ScrollView,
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

interface OpportunityDetailModalProps {
  item: Opportunity | null;
  isSaved: boolean;
  hasReminder: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onToggleReminder: (item: Opportunity) => void;
  onNotify: (msg: string) => void;
}

export function OpportunityDetailModal({
  item,
  isSaved,
  hasReminder,
  onClose,
  onToggleSave,
  onToggleReminder,
  onNotify,
}: OpportunityDetailModalProps) {
  const { theme } = useTheme();
  if (!item) return null;

  const accent = theme.categories[item.category] ?? theme.coral;
  const deadlineInfo = getDeadlineInfo(item.deadline);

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
    <Modal visible={!!item} animationType="fade" transparent onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.bgOverlay }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <View style={[styles.topBar, { backgroundColor: accent }]} />

          <View style={styles.headerRow}>
            <View style={[styles.tagPill, { backgroundColor: `${accent}22` }]}>
              <FontAwesome5 name="tag" size={11} color={accent} />
              <Text style={[styles.tagText, { color: accent }]}>
                {item.category.toUpperCase()} · {item.tag}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <FontAwesome5 name="times" size={16} color={theme.textDim} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
            <View style={styles.orgRow}>
              <FontAwesome5 name="building" size={13} color={accent} />
              <Text style={[styles.orgText, { color: theme.textDim }]}>
                {item.organization}
              </Text>
            </View>

            <View
              style={[
                styles.infoBox,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              {item.eligibility ? (
                <InfoItem
                  icon="user-graduate"
                  title="Eligibility"
                  value={item.eligibility}
                  accent={accent}
                />
              ) : null}
              {item.amount ? (
                <InfoItem
                  icon="trophy"
                  title="Amount / Perk"
                  value={item.amount}
                  accent={accent}
                />
              ) : null}
              {item.deadline ? (
                <InfoItem
                  icon="calendar-alt"
                  title={`Deadline (${deadlineInfo.badgeText})`}
                  value={item.deadline}
                  accent={accent}
                />
              ) : null}
              {item.details ? (
                <InfoItem
                  icon="info-circle"
                  title="Details"
                  value={item.details}
                  accent={accent}
                />
              ) : null}
              <InfoItem
                icon="link"
                title="Official Link"
                value={item.apply_url}
                accent={accent}
              />
            </View>
          </ScrollView>

          <View style={styles.footerRow}>
            <TouchableOpacity
              onPress={() => onToggleReminder(item)}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: hasReminder ? `${theme.amber}22` : theme.bgRaised,
                  borderColor: hasReminder ? theme.amber : theme.border,
                },
              ]}
            >
              <FontAwesome5
                name="bell"
                solid={hasReminder}
                size={15}
                color={hasReminder ? theme.amber : theme.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onToggleSave(item.id)}
              style={[
                styles.secondaryBtn,
                { backgroundColor: theme.bgRaised, borderColor: theme.border },
              ]}
            >
              <FontAwesome5
                name="bookmark"
                solid={isSaved}
                size={15}
                color={isSaved ? accent : theme.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShare}
              style={[
                styles.secondaryBtn,
                { backgroundColor: theme.bgRaised, borderColor: theme.border },
              ]}
            >
              <FontAwesome5 name="share-alt" size={15} color={theme.text} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              style={[styles.applyBtn, { backgroundColor: accent }]}
            >
              <Text style={styles.applyText}>Apply</Text>
              <FontAwesome5 name="external-link-alt" size={12} color="#0B0718" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function InfoItem({
  icon,
  title,
  value,
  accent,
}: {
  icon: string;
  title: string;
  value: string;
  accent: string;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.infoItem}>
      <FontAwesome5 name={icon} size={13} color={accent} style={{ marginTop: 3 }} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.infoLabel, { color: theme.textDim }]}>{title}</Text>
        <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    maxHeight: '82%',
    overflow: 'hidden',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 27,
    marginBottom: 8,
  },
  orgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  orgText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 14,
    gap: 12,
    marginBottom: 18,
  },
  infoItem: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 9,
  },
  secondaryBtn: {
    width: 44,
    height: 46,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADII.sm,
    height: 46,
  },
  applyText: {
    color: '#0B0718',
    fontSize: 14.5,
    fontWeight: '800',
  },
});

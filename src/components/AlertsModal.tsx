import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CATEGORIES } from '../data/seedOpportunities';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import {
  AlertPreferences,
  CategoryKey,
  NotificationType,
} from '../types/opportunity';

interface AlertsModalProps {
  visible: boolean;
  initialPrefs: AlertPreferences | null;
  onClose: () => void;
  onSubmit: (prefs: AlertPreferences) => Promise<void>;
  onSendTestNotification: () => Promise<void>;
}

const ALERT_TYPES: { key: NotificationType; label: string }[] = [
  { key: 'both', label: 'Both (New Opportunities + Deadline Alerts)' },
  { key: 'deadline_reminders', label: 'Only Deadline Reminders (3 Days Prior)' },
  { key: 'new_opportunities', label: 'Only New Opportunities in My Domain' },
];

export function AlertsModal({
  visible,
  initialPrefs,
  onClose,
  onSubmit,
  onSendTestNotification,
}: AlertsModalProps) {
  const { theme } = useTheme();
  const [email, setEmail] = useState('');
  const [fields, setFields] = useState<CategoryKey[]>([
    'scholarship',
    'internship',
    'hackathon',
  ]);
  const [notificationType, setNotificationType] =
    useState<NotificationType>('both');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialPrefs) {
      setEmail(initialPrefs.email);
      setFields(initialPrefs.fields);
      setNotificationType(initialPrefs.notification_type);
    }
  }, [initialPrefs, visible]);

  const toggleField = (key: CategoryKey) => {
    setFields((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSave = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (fields.length === 0) {
      setError('Select at least one field of interest.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        email: trimmed,
        fields,
        notification_type: notificationType,
      });
      onClose();
    } catch {
      setError('Failed to save alert preferences.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.overlay, { backgroundColor: theme.bgOverlay }]}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.headerTitleWrap}>
              <FontAwesome5 name="bell" size={16} color={theme.amber} />
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Notification & Email Alerts
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <FontAwesome5 name="times" size={16} color={theme.textDim} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <Text style={[styles.desc, { color: theme.textDim }]}>
              Get tailored alerts for new opportunities in your domain and never
              miss a deadline.
            </Text>

            {error ? (
              <View style={[styles.errorBox, { borderColor: theme.coral }]}>
                <Text style={[styles.errorText, { color: theme.coral }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: theme.text }]}>
              Your College / Personal Email *
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@university.edu"
              placeholderTextColor={theme.textDim}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: theme.text, marginTop: 14 }]}>
              Select Fields of Interest
            </Text>
            <View style={styles.grid}>
              {CATEGORIES.map((cat) => {
                const checked = fields.includes(cat.key);
                const accent = theme.categories[cat.key];
                return (
                  <TouchableOpacity
                    key={cat.key}
                    onPress={() => toggleField(cat.key)}
                    activeOpacity={0.85}
                    style={[
                      styles.checkboxItem,
                      {
                        backgroundColor: checked ? `${accent}20` : theme.bg,
                        borderColor: checked ? accent : theme.border,
                      },
                    ]}
                  >
                    <FontAwesome5
                      name={checked ? 'check-square' : 'square'}
                      solid={checked}
                      size={14}
                      color={checked ? accent : theme.textDim}
                    />
                    <Text style={[styles.checkboxLabel, { color: theme.text }]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.text, marginTop: 14 }]}>
              Notification Type
            </Text>
            <View style={styles.radioList}>
              {ALERT_TYPES.map((option) => {
                const selected = notificationType === option.key;
                return (
                  <TouchableOpacity
                    key={option.key}
                    onPress={() => setNotificationType(option.key)}
                    style={[
                      styles.radioRow,
                      {
                        backgroundColor: selected ? theme.bgRaised : theme.bg,
                        borderColor: selected ? theme.amber : theme.border,
                      },
                    ]}
                  >
                    <FontAwesome5
                      name={selected ? 'dot-circle' : 'circle'}
                      solid={selected}
                      size={14}
                      color={selected ? theme.amber : theme.textDim}
                    />
                    <Text style={[styles.radioLabel, { color: theme.text }]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              disabled={submitting}
              onPress={handleSave}
              activeOpacity={0.85}
              style={[
                styles.submitBtn,
                { backgroundColor: theme.amber, opacity: submitting ? 0.65 : 1 },
              ]}
            >
              <FontAwesome5 name="check-circle" size={14} color="#0B0718" />
              <Text style={styles.submitText}>
                {submitting ? 'Saving...' : 'Save Alert Preferences'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onSendTestNotification}
              activeOpacity={0.8}
              style={[
                styles.testBtn,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              <FontAwesome5 name="paper-plane" size={13} color={theme.teal} />
              <Text style={[styles.testBtnText, { color: theme.teal }]}>
                Send Test Device Reminder (3s)
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    padding: 18,
    paddingBottom: 34,
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 14,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  checkboxItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    borderWidth: 1,
    width: '48.5%',
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  radioList: {
    gap: 8,
    marginBottom: 18,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  radioLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingVertical: 14,
    borderRadius: RADII.md,
  },
  submitText: {
    color: '#0B0718',
    fontSize: 15,
    fontWeight: '800',
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    marginTop: 10,
  },
  testBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});

import React, { useState } from 'react';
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
import { CategoryKey, NewOpportunityInput } from '../types/opportunity';

interface AddOpportunityModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: NewOpportunityInput) => Promise<void>;
}

export function AddOpportunityModal({
  visible,
  onClose,
  onSubmit,
}: AddOpportunityModalProps) {
  const { theme } = useTheme();
  const [category, setCategory] = useState<CategoryKey>('scholarship');
  const [tag, setTag] = useState('');
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [amount, setAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setCategory('scholarship');
    setTag('');
    setTitle('');
    setOrganization('');
    setEligibility('');
    setAmount('');
    setDeadline('');
    setApplyUrl('');
    setDetails('');
    setError(null);
  };

  const handleSave = async () => {
    if (!tag.trim() || !title.trim() || !organization.trim() || !applyUrl.trim()) {
      setError('Please fill in Category, Tag, Title, Organization, and Apply URL.');
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(applyUrl.trim())
      ? applyUrl.trim()
      : `https://${applyUrl.trim()}`;

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        category,
        tag: tag.trim(),
        title: title.trim(),
        organization: organization.trim(),
        eligibility: eligibility.trim() || undefined,
        amount: amount.trim() || undefined,
        deadline: deadline.trim() || undefined,
        apply_url: normalizedUrl,
        details: details.trim() || undefined,
      });
      resetForm();
      onClose();
    } catch {
      setError('Could not save opportunity. Please try again.');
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
              <FontAwesome5 name="plus-circle" size={16} color={theme.coral} />
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Post New Opportunity
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <FontAwesome5 name="times" size={16} color={theme.textDim} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formBody}
          >
            {error ? (
              <View style={[styles.errorBox, { borderColor: theme.coral }]}>
                <Text style={[styles.errorText, { color: theme.coral }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: theme.text }]}>Category *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catChipRow}
            >
              {CATEGORIES.map((cat) => {
                const selected = category === cat.key;
                const accent = theme.categories[cat.key];
                return (
                  <TouchableOpacity
                    key={cat.key}
                    onPress={() => setCategory(cat.key)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: selected ? accent : theme.bg,
                        borderColor: selected ? accent : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        { color: selected ? '#0B0718' : theme.text },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Field
              label="Tag (e.g. AI, Corporate, Space) *"
              value={tag}
              onChangeText={setTag}
              placeholder="e.g. Space AI"
            />
            <Field
              label="Title *"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Google Cloud AI Hackathon 2026"
            />
            <Field
              label="Organization / Company *"
              value={organization}
              onChangeText={setOrganization}
              placeholder="e.g. Google India"
            />
            <Field
              label="Eligibility"
              value={eligibility}
              onChangeText={setEligibility}
              placeholder="e.g. All UG/PG Students"
            />
            <Field
              label="Amount / Stipend / Prize"
              value={amount}
              onChangeText={setAmount}
              placeholder="e.g. ₹1,00,000"
            />
            <Field
              label="Deadline"
              value={deadline}
              onChangeText={setDeadline}
              placeholder="e.g. 30 November 2026"
            />
            <Field
              label="Apply URL Link *"
              value={applyUrl}
              onChangeText={setApplyUrl}
              placeholder="https://..."
              autoCapitalize="none"
              keyboardType="url"
            />
            <Field
              label="Extra Details / Perks"
              value={details}
              onChangeText={setDetails}
              placeholder="Brief info or perks..."
              multiline
            />

            <TouchableOpacity
              disabled={submitting}
              onPress={handleSave}
              activeOpacity={0.85}
              style={[
                styles.submitBtn,
                { backgroundColor: theme.coral, opacity: submitting ? 0.65 : 1 },
              ]}
            >
              <FontAwesome5 name="paper-plane" size={14} color="#FFFFFF" />
              <Text style={styles.submitText}>
                {submitting ? 'Publishing...' : 'Save & Publish Opportunity'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  autoCapitalize,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences';
  keyboardType?: 'default' | 'url';
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textDim}
        multiline={multiline}
        autoCapitalize={autoCapitalize ?? 'sentences'}
        keyboardType={keyboardType ?? 'default'}
        style={[
          styles.input,
          multiline && styles.textArea,
          {
            backgroundColor: theme.bg,
            borderColor: theme.border,
            color: theme.text,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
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
  formBody: {
    padding: 18,
    paddingBottom: 34,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: 13,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  catChipRow: {
    gap: 8,
    paddingBottom: 14,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingVertical: 14,
    borderRadius: RADII.md,
    marginTop: 6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

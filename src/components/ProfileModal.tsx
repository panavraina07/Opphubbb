import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import { EducationLevel, StudentProfile } from '../types/opportunity';
import { EDUCATION_LEVELS } from '../utils/eligibility';

interface ProfileModalProps {
  visible: boolean;
  profile: StudentProfile;
  onClose: () => void;
  onSave: (profile: StudentProfile) => Promise<void>;
}

export function ProfileModal({
  visible,
  profile,
  onClose,
  onSave,
}: ProfileModalProps) {
  const { theme } = useTheme();
  const [name, setName] = useState(profile.name);
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    profile.educationLevel
  );
  const [needBasedEligible, setNeedBasedEligible] = useState(
    profile.needBasedEligible
  );
  const [womenSchemesOnly, setWomenSchemesOnly] = useState(
    profile.womenSchemesOnly
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setEducationLevel(profile.educationLevel);
    setNeedBasedEligible(profile.needBasedEligible);
    setWomenSchemesOnly(profile.womenSchemesOnly);
  }, [profile, visible]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        ...profile,
        name: name.trim(),
        educationLevel,
        needBasedEligible,
        womenSchemesOnly,
      });
      onClose();
    } finally {
      setSaving(false);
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
              <FontAwesome5 name="user-graduate" size={16} color={theme.teal} />
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Student Profile & Eligibility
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
              Set your academic level and eligibility preferences to filter
              matching opportunities on the Explore feed.
            </Text>

            <Text style={[styles.label, { color: theme.text }]}>
              Your Name (Optional)
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Panav"
              placeholderTextColor={theme.textDim}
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
              Education Level
            </Text>
            <View style={styles.levelGrid}>
              {EDUCATION_LEVELS.map((lvl) => {
                const selected = educationLevel === lvl.key;
                return (
                  <TouchableOpacity
                    key={lvl.key}
                    onPress={() => setEducationLevel(lvl.key)}
                    style={[
                      styles.levelChip,
                      {
                        backgroundColor: selected ? theme.teal : theme.bg,
                        borderColor: selected ? theme.teal : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.levelText,
                        { color: selected ? '#0B0718' : theme.text },
                      ]}
                    >
                      {lvl.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={[
                styles.switchRow,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              <View style={styles.switchTextWrap}>
                <Text style={[styles.switchTitle, { color: theme.text }]}>
                  Need-based / Financial Aid
                </Text>
                <Text style={[styles.switchSub, { color: theme.textDim }]}>
                  Prioritize scholarships, stipends & income-based schemes
                </Text>
              </View>
              <Switch
                value={needBasedEligible}
                onValueChange={setNeedBasedEligible}
                trackColor={{ false: theme.border, true: theme.teal }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View
              style={[
                styles.switchRow,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              <View style={styles.switchTextWrap}>
                <Text style={[styles.switchTitle, { color: theme.text }]}>
                  Women / Girl-Student Schemes
                </Text>
                <Text style={[styles.switchSub, { color: theme.textDim }]}>
                  Filter specifically for women-focused programs
                </Text>
              </View>
              <Switch
                value={womenSchemesOnly}
                onValueChange={setWomenSchemesOnly}
                trackColor={{ false: theme.border, true: theme.plum }}
                thumbColor="#FFFFFF"
              />
            </View>

            <TouchableOpacity
              disabled={saving}
              onPress={handleSave}
              activeOpacity={0.85}
              style={[
                styles.saveBtn,
                { backgroundColor: theme.teal, opacity: saving ? 0.65 : 1 },
              ]}
            >
              <FontAwesome5 name="check" size={14} color="#0B0718" />
              <Text style={styles.saveText}>
                {saving ? 'Saving...' : 'Save Eligibility Profile'}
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
    maxHeight: '84%',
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
  levelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  levelChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  levelText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 13,
    marginBottom: 12,
    gap: 12,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADII.md,
    marginTop: 6,
  },
  saveText: {
    color: '#0B0718',
    fontSize: 15,
    fontWeight: '800',
  },
});

import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { OpportunityCard } from '../components/OpportunityCard';
import { AuthUserSummary } from '../services/authService';
import { ReminderMap } from '../services/notificationService';
import {
  getApiBaseUrl,
  setApiBaseUrl,
  testBackendConnection,
} from '../services/opportunityService';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  seedSupabaseOpportunities,
  testSupabaseConnection,
} from '../services/supabaseClient';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';
import {
  AlertPreferences,
  AutoSyncStatus,
  BackendHealthResult,
  DataSource,
  Opportunity,
  StudentProfile,
} from '../types/opportunity';
import { EDUCATION_LEVELS } from '../utils/eligibility';

interface SavedScreenProps {
  authUser: AuthUserSummary | null;
  opportunities: Opportunity[];
  savedIds: string[];
  reminders: ReminderMap;
  profile: StudentProfile;
  alertPrefs: AlertPreferences | null;
  dataSource: DataSource;
  syncStatus: AutoSyncStatus;
  syncingLive: boolean;
  onToggleSave: (id: string) => void;
  onToggleReminder: (item: Opportunity) => void;
  onSelectOpportunity: (item: Opportunity) => void;
  onOpenAlerts: () => void;
  onOpenProfile: () => void;
  onSyncLive: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onBackendUpdated: () => void;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}

export function SavedScreen({
  authUser,
  opportunities,
  savedIds,
  reminders,
  profile,
  alertPrefs,
  dataSource,
  syncStatus,
  syncingLive,
  onToggleSave,
  onToggleReminder,
  onSelectOpportunity,
  onOpenAlerts,
  onOpenProfile,
  onSyncLive,
  onToggleAutoSync,
  onBackendUpdated,
  onSignOut,
  onNotify,
}: SavedScreenProps) {
  const { theme } = useTheme();
  const [supaUrl, setSupaUrl] = useState('');
  const [supaKey, setSupaKey] = useState('');
  const [supaTesting, setSupaTesting] = useState(false);
  const [supaSeeding, setSupaSeeding] = useState(false);
  const [supaHealth, setSupaHealth] = useState<BackendHealthResult | null>(null);

  const [apiInput, setApiInput] = useState('');
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<BackendHealthResult | null>(null);

  useEffect(() => {
    getSupabaseConfig()
      .then((cfg) => {
        setSupaUrl(cfg.url);
        setSupaKey(cfg.anonKey);
      })
      .catch(() => {});
    getApiBaseUrl().then(setApiInput).catch(() => {});
  }, []);

  const savedOpportunities = useMemo(
    () => opportunities.filter((item) => savedIds.includes(item.id)),
    [opportunities, savedIds]
  );

  const scheduledCount = Object.keys(reminders).length;
  const levelLabel =
    EDUCATION_LEVELS.find((l) => l.key === profile.educationLevel)?.label ??
    'All Levels';

  const handleTestAndSaveSupabase = async () => {
    setSupaTesting(true);
    try {
      const result = await testSupabaseConnection({
        url: supaUrl,
        anonKey: supaKey,
      });
      setSupaHealth(result);
      if (result.ok) {
        const saved = await saveSupabaseConfig({ url: supaUrl, anonKey: supaKey });
        setSupaUrl(saved.url);
        setSupaKey(saved.anonKey);
        onNotify(result.message);
        onBackendUpdated();
      } else {
        onNotify(result.message);
      }
    } finally {
      setSupaTesting(false);
    }
  };

  const handleSeedSupabase = async () => {
    setSupaSeeding(true);
    try {
      const result = await seedSupabaseOpportunities();
      onNotify(result.message);
      if (result.ok) {
        setSupaHealth({ ok: true, message: result.message });
        onBackendUpdated();
      }
    } finally {
      setSupaSeeding(false);
    }
  };

  const handleDisconnectSupabase = async () => {
    const fallback = await saveSupabaseConfig({ url: '', anonKey: '' });
    setSupaUrl(fallback.url);
    setSupaKey(fallback.anonKey);
    setSupaHealth(null);
    onNotify('Supabase disconnected');
    onBackendUpdated();
  };

  const handleTestAndSaveApi = async () => {
    const trimmed = apiInput.trim();
    if (!trimmed) {
      await setApiBaseUrl('');
      setHealth(null);
      onNotify('Cleared Flask API URL');
      onBackendUpdated();
      return;
    }

    setTesting(true);
    try {
      const result = await testBackendConnection(trimmed);
      setHealth(result);
      if (result.ok) {
        const normalized = await setApiBaseUrl(trimmed);
        setApiInput(normalized);
        onNotify(result.message);
        onBackendUpdated();
      } else {
        onNotify(result.message);
      }
    } finally {
      setTesting(false);
    }
  };

  const handleDisconnectApi = async () => {
    await setApiBaseUrl('');
    setApiInput('');
    setHealth(null);
    onNotify('Flask API disconnected');
    onBackendUpdated();
  };

  const sourceLabel =
    dataSource === 'supabase'
      ? 'Supabase Active'
      : dataSource === 'remote'
      ? 'Flask API Active'
      : 'Offline Seed Mode';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Signed-in Google Account */}
      {authUser ? (
        <View style={styles.section}>
          <Text style={[styles.heading, { color: theme.text }]}>Account</Text>
          <View
            style={[
              styles.panel,
              { backgroundColor: theme.bgAlt, borderColor: theme.border },
            ]}
          >
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.panelTitle, { color: theme.text }]}>
                  {authUser.fullName}
                </Text>
                <Text style={[styles.panelSub, { color: theme.textDim }]}>
                  {authUser.email}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onSignOut}
                style={[
                  styles.disconnectBtn,
                  {
                    backgroundColor: `${theme.coral}1A`,
                    borderColor: `${theme.coral}55`,
                    marginTop: 0,
                  },
                ]}
              >
                <Text style={[styles.disconnectText, { color: theme.coral }]}>
                  Sign Out
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : null}

      {/* Bookmarks */}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>
          Saved Opportunities ({savedOpportunities.length})
        </Text>
        <Text style={[styles.sub, { color: theme.textDim }]}>
          Bookmark cards or tap the bell icon to schedule local deadline
          reminders ({scheduledCount} active).
        </Text>

        {savedOpportunities.length === 0 ? (
          <View
            style={[
              styles.cardBox,
              { backgroundColor: theme.bgAlt, borderColor: theme.border },
            ]}
          >
            <FontAwesome5 name="bookmark" size={24} color={theme.textDim} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No saved opportunities yet
            </Text>
            <Text style={[styles.sub, { color: theme.textDim, textAlign: 'center' }]}>
              Tap the bookmark icon on any card to save it for quick access.
            </Text>
          </View>
        ) : (
          savedOpportunities.map((item) => (
            <OpportunityCard
              key={item.id}
              item={item}
              isSaved={true}
              hasReminder={Boolean(reminders[item.id])}
              onToggleSave={onToggleSave}
              onToggleReminder={onToggleReminder}
              onPressCard={onSelectOpportunity}
              onNotify={onNotify}
            />
          ))
        )}
      </View>

      {/* Live Market Auto-Scraper */}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>
          Live Opportunity Auto-Scraper
        </Text>
        <View
          style={[
            styles.panel,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.panelTitle, { color: theme.text }]}>
                Auto-discover on app open
              </Text>
              <Text style={[styles.panelSub, { color: theme.textDim }]}>
                Automatically checks Unstop, Devpost & India scholarship feeds
                every 6 hours and saves new items to Supabase.
              </Text>
            </View>
            <Switch
              value={syncStatus.enabled}
              onValueChange={onToggleAutoSync}
              trackColor={{ false: theme.border, true: theme.plum }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Text style={[styles.panelSub, { color: theme.textDim }]}>
            Last sync:{' '}
            {syncStatus.lastSyncedAt
              ? `${new Date(syncStatus.lastSyncedAt).toLocaleString()} (+${syncStatus.lastAddedCount} new)`
              : 'Not synced yet'}
          </Text>
          <Text style={[styles.panelSub, { color: theme.textDim }]}>
            {syncStatus.lastSourceSummary}
          </Text>

          <TouchableOpacity
            disabled={syncingLive}
            onPress={onSyncLive}
            style={[
              styles.btn,
              { backgroundColor: theme.plum, opacity: syncingLive ? 0.65 : 1 },
            ]}
          >
            <FontAwesome5 name="magic" size={13} color="#FFFFFF" />
            <Text style={styles.btnLightText}>
              {syncingLive
                ? 'Scraping Live Market...'
                : 'Scrape & Update New Opportunities Now'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Supabase Cloud Database */}
      <View style={styles.section}>
        <View style={styles.headingRow}>
          <Text style={[styles.heading, { color: theme.text }]}>
            Supabase Database
          </Text>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor:
                  dataSource === 'supabase'
                    ? `${theme.teal}22`
                    : `${theme.amber}20`,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: dataSource === 'supabase' ? theme.teal : theme.amber,
                },
              ]}
            >
              {sourceLabel}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.panel,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.panelSub, { color: theme.textDim }]}>
            Run supabase/schema.sql in your Supabase SQL Editor, then paste your
            Project URL and Anon Key below (or set them in .env).
          </Text>

          <Text style={[styles.inputLabel, { color: theme.text }]}>
            Supabase Project URL
          </Text>
          <TextInput
            value={supaUrl}
            onChangeText={setSupaUrl}
            placeholder="https://xyzcompany.supabase.co"
            placeholderTextColor={theme.textDim}
            autoCapitalize="none"
            keyboardType="url"
            style={[
              styles.input,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />

          <Text style={[styles.inputLabel, { color: theme.text }]}>
            Supabase Anon Public Key
          </Text>
          <TextInput
            value={supaKey}
            onChangeText={setSupaKey}
            placeholder="sb_publishable_... or eyJhbGci..."
            placeholderTextColor={theme.textDim}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.input,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />

          {supaHealth ? (
            <Text
              style={[
                styles.healthMsg,
                { color: supaHealth.ok ? theme.teal : theme.coral },
              ]}
            >
              {supaHealth.message}
            </Text>
          ) : null}

          <View style={styles.btnRow}>
            <TouchableOpacity
              disabled={supaTesting}
              onPress={handleTestAndSaveSupabase}
              style={[
                styles.btn,
                {
                  flex: 1,
                  backgroundColor: theme.teal,
                  opacity: supaTesting ? 0.65 : 1,
                },
              ]}
            >
              <FontAwesome5 name="database" size={13} color="#0B0718" />
              <Text style={styles.btnDarkText}>
                {supaTesting ? 'Connecting...' : 'Test & Connect'}
              </Text>
            </TouchableOpacity>

            {(supaUrl.trim().length > 0 || supaKey.trim().length > 0) && (
              <TouchableOpacity
                onPress={handleDisconnectSupabase}
                style={[
                  styles.disconnectBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.disconnectText, { color: theme.textDim }]}>
                  Reset
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {dataSource === 'supabase' && (
            <TouchableOpacity
              disabled={supaSeeding}
              onPress={handleSeedSupabase}
              style={[
                styles.outlineBtn,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.teal,
                  opacity: supaSeeding ? 0.65 : 1,
                },
              ]}
            >
              <FontAwesome5 name="seedling" size={13} color={theme.teal} />
              <Text style={[styles.outlineBtnText, { color: theme.teal }]}>
                {supaSeeding
                  ? 'Seeding...'
                  : 'Push 13 Starter Opportunities to Supabase'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Student Profile Summary */}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>
          Student Eligibility Profile
        </Text>
        <View
          style={[
            styles.panel,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.panelTitle, { color: theme.text }]}>
            {profile.name ? `${profile.name} · ${levelLabel}` : levelLabel}
          </Text>
          <Text style={[styles.panelSub, { color: theme.textDim }]}>
            Need-based filter: {profile.needBasedEligible ? 'On' : 'Off'} · Women
            schemes only: {profile.womenSchemesOnly ? 'On' : 'Off'}
          </Text>
          <TouchableOpacity
            onPress={onOpenProfile}
            style={[styles.btn, { backgroundColor: theme.teal }]}
          >
            <FontAwesome5 name="user-graduate" size={13} color="#0B0718" />
            <Text style={styles.btnDarkText}>Edit Eligibility Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Alert Preferences */}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>
          Notifications & Deadline Alerts
        </Text>
        <View
          style={[
            styles.panel,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          {alertPrefs ? (
            <>
              <Text style={[styles.panelTitle, { color: theme.text }]}>
                {alertPrefs.email}
              </Text>
              <Text style={[styles.panelSub, { color: theme.textDim }]}>
                Interests: {alertPrefs.fields.join(', ')}
              </Text>
              <Text style={[styles.panelSub, { color: theme.textDim }]}>
                Scheduled device reminders: {scheduledCount}
              </Text>
            </>
          ) : (
            <Text style={[styles.panelSub, { color: theme.textDim }]}>
              Configure alert preferences or send a test local notification.
            </Text>
          )}

          <TouchableOpacity
            onPress={onOpenAlerts}
            style={[styles.btn, { backgroundColor: theme.amber }]}
          >
            <FontAwesome5 name="bell" size={13} color="#0B0718" />
            <Text style={styles.btnDarkText}>
              {alertPrefs ? 'Manage Alerts & Test Notification' : 'Configure Alerts'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Optional Flask Backend Fallback */}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>
          Optional Flask Backend Sync
        </Text>
        <View
          style={[
            styles.panel,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.panelSub, { color: theme.textDim }]}>
            Used only when Supabase is not configured. Point to your local
            opphubb/backend server (e.g. http://172.16.114.102:5000/api).
          </Text>

          <TextInput
            value={apiInput}
            onChangeText={setApiInput}
            placeholder="http://172.16.114.102:5000/api"
            placeholderTextColor={theme.textDim}
            autoCapitalize="none"
            keyboardType="url"
            style={[
              styles.input,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />

          {health ? (
            <Text
              style={[
                styles.healthMsg,
                { color: health.ok ? theme.teal : theme.coral },
              ]}
            >
              {health.message}
            </Text>
          ) : null}

          <View style={styles.btnRow}>
            <TouchableOpacity
              disabled={testing}
              onPress={handleTestAndSaveApi}
              style={[
                styles.btn,
                {
                  flex: 1,
                  backgroundColor: theme.plum,
                  opacity: testing ? 0.65 : 1,
                },
              ]}
            >
              <FontAwesome5 name="sync-alt" size={13} color="#FFFFFF" />
              <Text style={styles.btnLightText}>
                {testing ? 'Testing...' : 'Test & Connect Flask'}
              </Text>
            </TouchableOpacity>

            {apiInput.trim().length > 0 ? (
              <TouchableOpacity
                onPress={handleDisconnectApi}
                style={[
                  styles.disconnectBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.disconnectText, { color: theme.textDim }]}>
                  Reset
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    marginBottom: 22,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heading: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  sub: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  cardBox: {
    alignItems: 'center',
    padding: 24,
    borderRadius: RADII.lg,
    borderWidth: 1,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  panel: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  panelTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  panelSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  healthMsg: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADII.sm,
    marginTop: 4,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: RADII.sm,
    borderWidth: 1,
    marginTop: 4,
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  disconnectBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    marginTop: 4,
  },
  disconnectText: {
    fontSize: 13,
    fontWeight: '700',
  },
  btnDarkText: {
    color: '#0B0718',
    fontWeight: '800',
    fontSize: 13.5,
  },
  btnLightText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
});

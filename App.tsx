import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { AddOpportunityModal } from './src/components/AddOpportunityModal';
import { AlertsModal } from './src/components/AlertsModal';
import { HeaderBar } from './src/components/HeaderBar';
import { OpportunityDetailModal } from './src/components/OpportunityDetailModal';
import { ProfileModal } from './src/components/ProfileModal';
import { ToastBanner } from './src/components/ToastBanner';
import { HomeScreen } from './src/screens/HomeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SavedScreen } from './src/screens/SavedScreen';
import {
  AuthUserSummary,
  extractUserSummary,
  signOutUser,
} from './src/services/authService';
import {
  getScheduledReminders,
  ReminderMap,
  sendTestReminderNotification,
  toggleDeadlineReminder,
} from './src/services/notificationService';
import {
  addOpportunity,
  getAlertPreferences,
  getSavedIds,
  loadOpportunities,
  saveAlertPreferences,
  toggleSavedId,
} from './src/services/opportunityService';
import {
  DEFAULT_PROFILE,
  getStudentProfile,
  saveStudentProfile,
} from './src/services/profileService';
import {
  getAutoSyncStatus,
  runAutoScrapeSync,
  setAutoSyncEnabled,
  shouldRunAutoSync,
} from './src/services/scraperService';
import { getActiveSupabaseClient } from './src/services/supabaseClient';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import {
  AlertPreferences,
  AutoSyncStatus,
  DataSource,
  NewOpportunityInput,
  Opportunity,
  StudentProfile,
} from './src/types/opportunity';

type ActiveTab = 'explore' | 'saved';

function OpportunityHubShell({
  authUser,
  onSignOut,
}: {
  authUser: AuthUserSummary;
  onSignOut: () => void;
}) {
  const { theme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<ActiveTab>('explore');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [dataSource, setDataSource] = useState<DataSource>('local');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [reminders, setReminders] = useState<ReminderMap>({});
  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences | null>(null);
  const [syncStatus, setSyncStatus] = useState<AutoSyncStatus>({
    enabled: true,
    lastSyncedAt: null,
    lastAddedCount: 0,
    lastSourceSummary: 'Not synced yet',
  });
  const [refreshing, setRefreshing] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const executeLiveScrape = useCallback(
    async (baseItems: Opportunity[], silentIfZero = false) => {
      setSyncingLive(true);
      try {
        const result = await runAutoScrapeSync(baseItems);
        setSyncStatus(result.status);

        if (result.addedCount > 0) {
          const refreshed = await loadOpportunities();
          setOpportunities(refreshed.items);
          setDataSource(refreshed.source);
          showToast(
            `Auto-discovered ${result.addedCount} new ${
              result.addedCount === 1 ? 'opportunity' : 'opportunities'
            }!`
          );
        } else if (!silentIfZero) {
          showToast(
            result.totalFetched > 0
              ? 'Already up to date with latest opportunities!'
              : 'Could not reach live feeds right now.'
          );
        }
      } catch {
        if (!silentIfZero) showToast('Live scraper failed. Try again shortly.');
      } finally {
        setSyncingLive(false);
      }
    },
    [showToast]
  );

  const hydrateData = useCallback(
    async (allowAutoScrape = false) => {
      setRefreshing(true);
      try {
        const [
          { items, source },
          ids,
          prefs,
          reminderMap,
          studentProfile,
          autoStatus,
        ] = await Promise.all([
          loadOpportunities(),
          getSavedIds(),
          getAlertPreferences(),
          getScheduledReminders(),
          getStudentProfile(),
          getAutoSyncStatus(),
        ]);

        setOpportunities(items);
        setDataSource(source);
        setSavedIds(ids);
        setAlertPrefs(prefs);
        setReminders(reminderMap);
        setProfile({
          ...studentProfile,
          name: studentProfile.name || authUser.fullName.split(' ')[0],
        });
        setSyncStatus(autoStatus);

        if (allowAutoScrape && (await shouldRunAutoSync())) {
          void executeLiveScrape(items, true);
        }
      } finally {
        setRefreshing(false);
      }
    },
    [authUser.fullName, executeLiveScrape]
  );

  useEffect(() => {
    hydrateData(true);
  }, [hydrateData]);

  const handleToggleAutoSync = async (enabled: boolean) => {
    const next = await setAutoSyncEnabled(enabled);
    setSyncStatus(next);
    showToast(
      enabled ? 'Auto-scraper enabled (every 6h)' : 'Auto-scraper paused'
    );
  };

  const handleToggleSave = async (id: string) => {
    const nextIds = await toggleSavedId(id);
    setSavedIds(nextIds);
    showToast(
      nextIds.includes(id)
        ? 'Saved to your bookmarks'
        : 'Removed from bookmarks'
    );
  };

  const handleToggleReminder = async (item: Opportunity) => {
    try {
      const result = await toggleDeadlineReminder(item);
      setReminders(result.reminders);
      showToast(result.summary);
    } catch (err: any) {
      showToast(
        err?.message === 'Notification permission denied'
          ? 'Please allow notifications in phone settings'
          : 'Could not schedule reminder'
      );
    }
  };

  const handleSendTestNotification = async () => {
    try {
      await sendTestReminderNotification();
      showToast('Test reminder firing in 3 seconds!');
    } catch {
      showToast('Please enable notification permissions');
    }
  };

  const handleAddOpportunity = async (input: NewOpportunityInput) => {
    const { item, syncedTarget } = await addOpportunity(input);
    setOpportunities((prev) => [item, ...prev]);
    showToast(
      syncedTarget === 'supabase'
        ? 'Opportunity saved to Supabase!'
        : syncedTarget === 'remote'
        ? 'Opportunity published to Flask backend!'
        : 'Opportunity added locally!'
    );
  };

  const handleSaveAlerts = async (prefs: AlertPreferences) => {
    const { syncedTarget } = await saveAlertPreferences(prefs);
    setAlertPrefs(prefs);
    showToast(
      syncedTarget === 'supabase'
        ? 'Alert preferences saved to Supabase!'
        : syncedTarget === 'remote'
        ? 'Alert preferences synced to backend!'
        : 'Alert preferences saved on device!'
    );
  };

  const handleSaveProfile = async (nextProfile: StudentProfile) => {
    const saved = await saveStudentProfile(nextProfile);
    setProfile(saved);
    showToast('Eligibility profile updated!');
  };

  const hasActiveProfile =
    profile.educationLevel !== 'all' ||
    profile.needBasedEligible ||
    profile.womenSchemesOnly;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.safeRoot, { backgroundColor: theme.bg }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <HeaderBar
        onOpenAdd={() => setAddModalOpen(true)}
        onOpenAlerts={() => setAlertsModalOpen(true)}
        onOpenProfile={() => setProfileModalOpen(true)}
        hasActiveProfile={hasActiveProfile}
      />

      <View style={styles.mainContent}>
        {activeTab === 'explore' ? (
          <HomeScreen
            opportunities={opportunities}
            savedIds={savedIds}
            reminders={reminders}
            profile={profile}
            dataSource={dataSource}
            refreshing={refreshing}
            syncingLive={syncingLive}
            onRefresh={() => hydrateData(false)}
            onSyncLive={() => executeLiveScrape(opportunities, false)}
            onToggleSave={handleToggleSave}
            onToggleReminder={handleToggleReminder}
            onSelectOpportunity={setSelectedOpp}
            onOpenProfile={() => setProfileModalOpen(true)}
            onNotify={showToast}
          />
        ) : (
          <SavedScreen
            authUser={authUser}
            opportunities={opportunities}
            savedIds={savedIds}
            reminders={reminders}
            profile={profile}
            alertPrefs={alertPrefs}
            dataSource={dataSource}
            syncStatus={syncStatus}
            syncingLive={syncingLive}
            onToggleSave={handleToggleSave}
            onToggleReminder={handleToggleReminder}
            onSelectOpportunity={setSelectedOpp}
            onOpenAlerts={() => setAlertsModalOpen(true)}
            onOpenProfile={() => setProfileModalOpen(true)}
            onSyncLive={() => executeLiveScrape(opportunities, false)}
            onToggleAutoSync={handleToggleAutoSync}
            onBackendUpdated={() => hydrateData(false)}
            onSignOut={onSignOut}
            onNotify={showToast}
          />
        )}
      </View>

      {/* Bottom Tab Navigation */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: theme.bgAlt, borderTopColor: theme.border },
        ]}
      >
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab('explore')}
          activeOpacity={0.8}
        >
          <FontAwesome5
            name="compass"
            solid={activeTab === 'explore'}
            size={18}
            color={activeTab === 'explore' ? theme.coral : theme.textDim}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'explore' ? theme.coral : theme.textDim },
            ]}
          >
            Explore
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setAddModalOpen(true)}
          activeOpacity={0.85}
        >
          <View style={[styles.centerFab, { backgroundColor: theme.coral }]}>
            <FontAwesome5 name="plus" size={16} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab('saved')}
          activeOpacity={0.8}
        >
          <FontAwesome5
            name="bookmark"
            solid={activeTab === 'saved'}
            size={18}
            color={activeTab === 'saved' ? theme.amber : theme.textDim}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'saved' ? theme.amber : theme.textDim },
            ]}
          >
            Saved ({savedIds.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modals */}
      <AddOpportunityModal
        visible={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleAddOpportunity}
      />

      <AlertsModal
        visible={alertsModalOpen}
        initialPrefs={alertPrefs}
        onClose={() => setAlertsModalOpen(false)}
        onSubmit={handleSaveAlerts}
        onSendTestNotification={handleSendTestNotification}
      />

      <ProfileModal
        visible={profileModalOpen}
        profile={profile}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />

      <OpportunityDetailModal
        item={selectedOpp}
        isSaved={selectedOpp ? savedIds.includes(selectedOpp.id) : false}
        hasReminder={selectedOpp ? Boolean(reminders[selectedOpp.id]) : false}
        onClose={() => setSelectedOpp(null)}
        onToggleSave={handleToggleSave}
        onToggleReminder={handleToggleReminder}
        onNotify={showToast}
      />

      <ToastBanner message={toastMessage} />
    </SafeAreaView>
  );
}

function AuthGate() {
  const { theme } = useTheme();
  const [checking, setChecking] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);

  const syncSession = useCallback(async () => {
    const supabase = await getActiveSupabaseClient();
    if (!supabase) {
      setAuthUser(null);
      setChecking(false);
      return;
    }

    const { data } = await supabase.auth.getSession();
    setAuthUser(extractUserSummary(data.session?.user ?? null));
    setChecking(false);
  }, []);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    (async () => {
      await syncSession();
      const supabase = await getActiveSupabaseClient();
      if (!supabase) return;
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setAuthUser(extractUserSummary(session?.user ?? null));
      });
      unsubscribe = () => data.subscription.unsubscribe();
    })();

    return () => {
      unsubscribe?.();
    };
  }, [syncSession]);

  const handleSignOut = async () => {
    await signOutUser();
    setAuthUser(null);
  };

  if (checking) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.coral} />
      </View>
    );
  }

  if (!authUser) {
    return <LoginScreen onSignedIn={syncSession} />;
  }

  return <OpportunityHubShell authUser={authUser} onSignOut={handleSignOut} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthGate />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainContent: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  centerFab: {
    width: 44,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

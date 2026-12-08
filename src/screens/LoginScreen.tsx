import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  getGoogleRedirectUri,
  signInWithGoogle,
} from '../services/authService';
import { useTheme } from '../theme/ThemeContext';
import { RADII } from '../theme/tokens';

interface LoginScreenProps {
  onSignedIn?: () => void;
}

const HIGHLIGHTS = [
  {
    icon: 'award',
    text: 'Scholarships, internships, hackathons & govt. schemes in one hub',
    colorKey: 'amber' as const,
  },
  {
    icon: 'sync-alt',
    text: 'Auto-discovers fresh opportunities live from the web into Supabase',
    colorKey: 'teal' as const,
  },
  {
    icon: 'bell',
    text: 'Deadline countdowns, eligibility matching & local reminders',
    colorKey: 'plum' as const,
  },
];

export function LoginScreen({ onSignedIn }: LoginScreenProps) {
  const { theme, isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await signInWithGoogle();
      if (res.error) {
        setError(res.error);
      } else if (res.session && onSignedIn) {
        onSignedIn();
      }
    } catch (err: any) {
      setError(err?.message ?? 'Unexpected error during Google sign-in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.safeRoot, { backgroundColor: theme.bg }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={[styles.logoBadge, { backgroundColor: `${theme.coral}20` }]}>
            <FontAwesome5 name="graduation-cap" size={16} color={theme.coral} />
          </View>
          <Text style={[styles.brandText, { color: theme.text }]}>
            Opportunity<Text style={{ color: theme.coral }}>Hub</Text>
          </Text>
        </View>

        <TouchableOpacity
          onPress={toggleTheme}
          style={[
            styles.themeBtn,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
          accessibilityLabel="Toggle theme"
        >
          <FontAwesome5
            name={isDark ? 'sun' : 'moon'}
            size={14}
            color={isDark ? theme.amber : theme.plum}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.centerWrap}>
        <LinearGradient
          colors={[`${theme.plum}24`, `${theme.coral}16`, 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.card,
            { backgroundColor: theme.bgAlt, borderColor: theme.border },
          ]}
        >
          <View
            style={[
              styles.pill,
              { backgroundColor: theme.bgRaised, borderColor: theme.border },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: theme.teal }]} />
            <Text style={[styles.pillText, { color: theme.text }]}>
              Student Opportunity Portal · 2026–27
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>
            Sign in to explore{' '}
            <Text style={{ color: theme.coral }}>opportunities</Text>
          </Text>

          <Text style={[styles.subtitle, { color: theme.textDim }]}>
            Continue with your Google account to unlock curated scholarships,
            internships, hackathons, and personalized deadline tracking.
          </Text>

          <View style={styles.highlights}>
            {HIGHLIGHTS.map((item) => {
              const accent = theme[item.colorKey];
              return (
                <View key={item.text} style={styles.highlightRow}>
                  <View
                    style={[styles.iconCircle, { backgroundColor: `${accent}20` }]}
                  >
                    <FontAwesome5 name={item.icon} size={12} color={accent} />
                  </View>
                  <Text style={[styles.highlightText, { color: theme.text }]}>
                    {item.text}
                  </Text>
                </View>
              );
            })}
          </View>

          {error ? (
            <View style={[styles.errorBox, { borderColor: theme.coral }]}>
              <Text style={[styles.errorText, { color: theme.coral }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            disabled={loading}
            onPress={handleGoogleLogin}
            activeOpacity={0.85}
            style={[
              styles.googleBtn,
              {
                backgroundColor: isDark ? '#FFFFFF' : '#0A1628',
                opacity: loading ? 0.7 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color={isDark ? '#0B0718' : '#FFFFFF'}
              />
            ) : (
              <FontAwesome5
                name="google"
                size={16}
                color={isDark ? '#DB4437' : '#FFFFFF'}
              />
            )}
            <Text
              style={[
                styles.googleBtnText,
                { color: isDark ? '#0B0718' : '#FFFFFF' },
              ]}
            >
              {loading ? 'Connecting to Google...' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>

          <Text style={[styles.redirectNote, { color: theme.textDim }]}>
            Redirect URI: {getGoogleRedirectUri()}
          </Text>
        </LinearGradient>
      </View>

      <Text style={[styles.footer, { color: theme.textDim }]}>
        Secured with Supabase Auth · Google OAuth 2.0
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    paddingHorizontal: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    marginBottom: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },
  highlights: {
    gap: 11,
    marginBottom: 20,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: RADII.md,
  },
  googleBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  redirectNote: {
    fontSize: 10.5,
    textAlign: 'center',
    marginTop: 12,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    paddingBottom: 14,
  },
});

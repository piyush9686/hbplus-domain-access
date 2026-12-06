import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, SafeAreaView, View, Text, Pressable,
  StyleSheet, Platform, ScrollView
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { ResponseType } from 'expo-auth-session';
import { GoogleAuthProvider, signInWithCredential, signOut } from 'firebase/auth';
import { firebaseAuth } from './src/config/firebase';
import { apiRequest, saveSessionToken, clearSessionToken } from './src/services/api';

WebBrowser.maybeCompleteAuthSession();

const DOMAIN_ERROR = 'Access restricted. Please login using your official domain email.';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    responseType: ResponseType.IdToken,
    scopes: ['openid', 'profile', 'email']
  });

  useEffect(() => {
    let active = true;
    apiRequest('/auth/me')
      .then(data => { if (active) setUser(data.user); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (response?.type !== 'success') return;
    const idToken = response.params?.id_token || response.authentication?.idToken;
    if (!idToken) {
      setError('Google did not return an ID token. Check your OAuth client configuration.');
      return;
    }
    finishGoogleLogin(idToken);
  }, [response]);

  async function finishGoogleLogin(googleIdToken) {
    setBusy(true);
    setError('');
    try {
      const credential = GoogleAuthProvider.credential(googleIdToken);
      const result = await signInWithCredential(firebaseAuth, credential);
      const firebaseIdToken = await result.user.getIdToken(true);
      const data = await apiRequest('/auth/session', {
        method: 'POST',
        body: JSON.stringify({ idToken: firebaseIdToken })
      });
      if (Platform.OS !== 'web') await saveSessionToken(data.token);
      setUser(data.user);
    } catch (err) {
      await signOut(firebaseAuth).catch(() => {});
      await clearSessionToken();
      setError(err.message || DOMAIN_ERROR);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
      await signOut(firebaseAuth).catch(() => {});
      await clearSessionToken();
      setUser(null);
      setError('');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin() {
    setError('');
    try {
      await promptAsync();
    } catch (err) {
      setError(err.message || 'Unable to start Google sign-in.');
    }
  }

  if (loading) {
    return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color="#3157D5" /><Text style={styles.muted}>Checking your session…</Text></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.brandRow}>
          <View style={styles.logo}><Text style={styles.logoText}>H</Text></View>
          <Text style={styles.brand}>HBPLUS <Text style={styles.brandLight}>ACCESS</Text></Text>
        </View>

        {!user ? (
          <View style={styles.authCard}>
            <View style={styles.eyebrow}><Text style={styles.eyebrowText}>OFFICIAL WORKSPACE</Text></View>
            <Text style={styles.heading}>Welcome back.</Text>
            <Text style={styles.subtitle}>Sign in with your official HBPlus Google account to securely access your workspace.</Text>
            {!!error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}
            <Pressable
              accessibilityRole="button"
              disabled={!request || busy}
              onPress={handleLogin}
              style={({ pressed }) => [styles.googleButton, pressed && styles.pressed, (!request || busy) && styles.disabled]}
            >
              {busy ? <ActivityIndicator color="#172033" /> : <Text style={styles.googleG}>G</Text>}
              <Text style={styles.googleButtonText}>{busy ? 'Signing you in…' : 'Continue with Google'}</Text>
            </Pressable>
            <View style={styles.domainNote}><Text style={styles.domainIcon}>✓</Text><Text style={styles.domainText}>Restricted access · @hbplus.fit accounts only</Text></View>
            <Text style={styles.privacy}>Your account is verified securely before access is granted.</Text>
          </View>
        ) : (
          <View style={styles.dashboard}>
            <View style={styles.topLine}>
              <View>
                <Text style={styles.eyebrowText}>SECURE WORKSPACE</Text>
                <Text style={styles.heading}>Dashboard</Text>
              </View>
              <Pressable onPress={handleLogout} disabled={busy} style={styles.logoutButton}>
                <Text style={styles.logoutText}>{busy ? 'Please wait…' : 'Log out'}</Text>
              </Pressable>
            </View>
            <View style={styles.welcomeCard}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{(user.name || user.email || 'U').charAt(0).toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.welcomeTitle}>You're signed in.</Text>
                <Text style={styles.userEmail}>{user.email}</Text>
              </View>
              <View style={styles.status}><Text style={styles.statusText}>VERIFIED</Text></View>
            </View>
            <View style={styles.statGrid}>
              <View style={styles.statCard}><Text style={styles.statLabel}>ACCOUNT STATUS</Text><Text style={styles.statValue}>Active</Text><Text style={styles.statHint}>Domain verified</Text></View>
              <View style={styles.statCard}><Text style={styles.statLabel}>YOUR ROLE</Text><Text style={styles.statValue}>{user.role === 'admin' ? 'Admin' : 'User'}</Text><Text style={styles.statHint}>Access permissions</Text></View>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Access granted</Text>
              <Text style={styles.infoText}>Your Google account has been verified and matches the authorized @hbplus.fit domain. Protected workspace access is now enabled.</Text>
            </View>
            {user.role === 'admin' && <View style={styles.adminCard}><Text style={styles.infoTitle}>Administrator access</Text><Text style={styles.infoText}>Your account has administrator privileges. The protected admin API is available to this account.</Text></View>}
            {!!error && <Text style={styles.errorText}>{error}</Text>}
          </View>
        )}
        <Text style={styles.footer}>HBPLUS ACCESS · SECURE AUTHENTICATION</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F6FB' },
  page: { flexGrow: 1, minHeight: '100%', justifyContent: 'center', alignItems: 'center', padding: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F6FB', gap: 12 },
  brandRow: { width: '100%', maxWidth: 980, flexDirection: 'row', alignItems: 'center', marginBottom: 34 },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#3157D5', alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  logoText: { color: '#fff', fontWeight: '900', fontSize: 22 },
  brand: { color: '#172033', fontWeight: '900', letterSpacing: 1.4, fontSize: 14 },
  brandLight: { color: '#7D879A', fontWeight: '600' },
  authCard: { width: '100%', maxWidth: 460, backgroundColor: '#fff', borderRadius: 24, padding: 34, borderWidth: 1, borderColor: '#E8ECF4', shadowColor: '#172033', shadowOpacity: 0.06, shadowRadius: 30, shadowOffset: { width: 0, height: 12 }, elevation: 3 },
  eyebrow: { alignSelf: 'flex-start', backgroundColor: '#EEF2FF', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 20, marginBottom: 20 },
  eyebrowText: { color: '#3157D5', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  heading: { fontSize: 34, lineHeight: 40, color: '#172033', fontWeight: '800', letterSpacing: -1.1 },
  subtitle: { color: '#68748A', fontSize: 15, lineHeight: 24, marginTop: 12, marginBottom: 26 },
  googleButton: { height: 54, borderRadius: 12, borderWidth: 1, borderColor: '#DCE1EA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#fff' },
  googleG: { fontSize: 20, fontWeight: '900', color: '#4285F4' },
  googleButtonText: { color: '#202B3C', fontWeight: '700', fontSize: 14 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
  domainNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 22 },
  domainIcon: { color: '#16865B', fontWeight: '900', fontSize: 15 },
  domainText: { color: '#47556B', fontSize: 12, fontWeight: '700' },
  privacy: { color: '#98A1B1', fontSize: 11, textAlign: 'center', marginTop: 22, lineHeight: 17 },
  errorBox: { backgroundColor: '#FFF1F0', borderColor: '#FFD8D4', borderWidth: 1, padding: 12, borderRadius: 10, marginBottom: 16 },
  errorText: { color: '#B42318', fontSize: 13, lineHeight: 19 },
  dashboard: { width: '100%', maxWidth: 820, backgroundColor: '#fff', padding: 30, borderRadius: 24, borderWidth: 1, borderColor: '#E8ECF4' },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 },
  logoutButton: { borderWidth: 1, borderColor: '#DCE1EA', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  logoutText: { color: '#344054', fontSize: 13, fontWeight: '700' },
  welcomeCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F7F8FC', borderRadius: 16, padding: 18, marginBottom: 16 },
  avatar: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#DCE5FF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#3157D5', fontSize: 21, fontWeight: '800' },
  welcomeTitle: { fontSize: 17, fontWeight: '800', color: '#172033' },
  userEmail: { color: '#69758A', fontSize: 13, marginTop: 4 },
  status: { backgroundColor: '#E5F7EF', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { color: '#16865B', fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  statGrid: { flexDirection: 'row', gap: 14, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E8ECF4', borderRadius: 15, padding: 18 },
  statLabel: { color: '#8993A5', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  statValue: { color: '#172033', fontSize: 23, fontWeight: '800', marginTop: 9 },
  statHint: { color: '#8993A5', fontSize: 11, marginTop: 4 },
  infoCard: { backgroundColor: '#EEF3FF', borderRadius: 15, padding: 20 },
  adminCard: { backgroundColor: '#F2EDFF', borderRadius: 15, padding: 20, marginTop: 14 },
  infoTitle: { color: '#172033', fontSize: 15, fontWeight: '800', marginBottom: 7 },
  infoText: { color: '#5D6B83', fontSize: 13, lineHeight: 21 },
  muted: { color: '#68748A', marginTop: 10 },
  footer: { color: '#A1A9B7', fontSize: 9, letterSpacing: 1.2, fontWeight: '700', marginTop: 28 }
});

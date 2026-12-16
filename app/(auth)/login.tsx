import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Theme } from '../../constants/theme';
import { ENDPOINTS } from '../../config/config';
import { apiRequest } from '../../config/api';

export default function LoginScreen() {
  const router = useRouter();
  const [role, setRole] = useState<'user' | 'executive'>('user');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigateByRole = () => {
    if (role === 'user') {
      router.replace('/(user)/listings');
    } else {
      router.replace('/(executive)/dashboard');
    }
  };

  const handleSignIn = async () => {
    if (!identifier.trim() || !password.trim()) {
      Alert.alert('Missing Details', 'Please enter your login ID/email and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiRequest(ENDPOINTS.LOGIN, {
        method: 'POST',
        body: {
          role,
          identifier: identifier.trim(),
          email: identifier.trim(),
          mobile: identifier.trim(),
          password,
        },
      });

      const isSuccess =
        response?.status === 'success' ||
        response?.success === true ||
        Boolean(response?.user) ||
        Boolean(response?.data);

      if (isSuccess) {
        navigateByRole();
      } else {
        Alert.alert('Sign In Failed', response?.message || 'Invalid credentials.');
      }
    } catch (error: any) {
      Alert.alert(
        'Connection Error',
        error?.message || 'Could not reach the server. Check your API URL in config/config.ts.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Clean Top Header — No Side Menu Button on Login */}
      <View style={styles.topBar}>
        <View style={styles.brandGroup}>
          <View style={styles.logoMark}>
            <Ionicons name="business" size={20} color="#FFF" />
          </View>
          <View>
            <Text style={Theme.fonts.brand}>DzitalInfo</Text>
            <View style={styles.locRow}>
              <Ionicons name="location-outline" size={12} color={Theme.colors.textMuted} />
              <Text style={Theme.fonts.caption}>Verified Properties & Field Portal</Text>
            </View>
          </View>
        </View>
        <View style={styles.badgePill}>
          <Ionicons name="shield-checkmark" size={15} color={Theme.colors.primary} />
          <Text style={styles.badgeText}>Secure</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.greetingBlock}>
            <Text style={styles.greetingTitle}>Welcome back, Sign In</Text>
            <Text style={styles.greetingSub}>
              Access your properties, bookings, or field verification dashboard
            </Text>
          </View>

          {/* Pill Role Switcher */}
          <View style={styles.segmentTrack}>
            <TouchableOpacity
              style={[styles.segmentPill, role === 'user' && styles.segmentPillActive]}
              onPress={() => setRole('user')}
              disabled={loading}
            >
              <Ionicons
                name="home-outline"
                size={16}
                color={role === 'user' ? Theme.colors.darkText : Theme.colors.textMuted}
              />
              <Text style={[styles.segmentText, role === 'user' && styles.segmentTextActive]}>
                User / Owner
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.segmentPill, role === 'executive' && styles.segmentPillActive]}
              onPress={() => setRole('executive')}
              disabled={loading}
            >
              <Ionicons
                name="briefcase-outline"
                size={16}
                color={role === 'executive' ? Theme.colors.darkText : Theme.colors.textMuted}
              />
              <Text style={[styles.segmentText, role === 'executive' && styles.segmentTextActive]}>
                Executive Portal
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Login Card */}
          <View style={styles.card}>
            <Text style={styles.label}>
              {role === 'user' ? 'Mobile Number or Email' : 'Official Email or Employee ID'}
            </Text>
            <View style={styles.inputWrapper}>
              <Ionicons
                name={role === 'user' ? 'call-outline' : 'id-card-outline'}
                size={18}
                color={Theme.colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder={role === 'user' ? '+91 98765 43210' : 'EMP-2048 or name@dzitalinfo.com'}
                placeholderTextColor="#94A3B8"
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            <View style={styles.labelRow}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity disabled={loading}>
                <Text style={styles.forgotLink}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={18} color={Theme.colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} disabled={loading}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={Theme.colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
              onPress={handleSignIn}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>
                    {role === 'user' ? 'Sign In to User Panel' : 'Sign In to Executive Panel'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFF" />
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.otpBtn} onPress={navigateByRole} disabled={loading}>
              <Ionicons name="chatbubble-ellipses-outline" size={16} color="#FFF" />
              <Text style={styles.otpBtnText}>Quick Login via Mobile OTP</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Registration Card */}
          <View style={styles.footerCard}>
            <View style={styles.footerLeftAccent} />
            <View style={styles.footerContent}>
              <Text style={styles.footerTitle}>New to DzitalInfo?</Text>
              <Text style={styles.footerSub}>
                {role === 'user'
                  ? 'Create a buyer or property owner account'
                  : 'Complete partner & field agent KYC'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.registerPill}
              onPress={() =>
                router.push(role === 'user' ? '/(auth)/register' : '/(auth)/exec-kyc')
              }
              disabled={loading}
            >
              <Text style={styles.registerPillText}>Register →</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: Theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  brandGroup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Theme.colors.primaryLight,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: Theme.colors.primary },
  scrollContent: { padding: 18, paddingBottom: 32 },
  greetingBlock: { marginBottom: 18, marginTop: 4 },
  greetingTitle: { fontSize: 22, fontWeight: '800', color: Theme.colors.darkText, letterSpacing: -0.4 },
  greetingSub: { fontSize: 13, color: Theme.colors.textMuted, marginTop: 4, lineHeight: 18 },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  segmentPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  segmentPillActive: {
    backgroundColor: Theme.colors.card,
    ...Theme.shadow,
  },
  segmentText: { fontSize: 13, fontWeight: '600', color: Theme.colors.textMuted },
  segmentTextActive: { color: Theme.colors.darkText, fontWeight: '700' },
  card: {
    backgroundColor: Theme.colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    ...Theme.shadow,
  },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 12, fontWeight: '700', color: Theme.colors.darkText, marginBottom: 6 },
  forgotLink: { fontSize: 12, fontWeight: '600', color: Theme.colors.primary, marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 14,
    color: Theme.colors.darkText,
  },
  primaryBtn: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  otpBtn: {
    backgroundColor: Theme.colors.secondary,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  otpBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: 14,
    marginTop: 18,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    overflow: 'hidden',
    ...Theme.shadow,
  },
  footerLeftAccent: { width: 5, height: '100%', backgroundColor: Theme.colors.primary },
  footerContent: { flex: 1, paddingVertical: 14, paddingHorizontal: 14 },
  footerTitle: { fontSize: 14, fontWeight: '700', color: Theme.colors.darkText },
  footerSub: { fontSize: 12, color: Theme.colors.textMuted, marginTop: 2 },
  registerPill: {
    backgroundColor: Theme.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 14,
  },
  registerPillText: { color: Theme.colors.primary, fontSize: 12, fontWeight: '700' },
});
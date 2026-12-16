import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

export default function RegisterScreen() {
  const router = useRouter();
  const [role, setRole] = useState<'buyer' | 'owner'>('buyer');

  return (
    <SafeAreaView style={styles.container}>
      <Header title="User Registration" subtitle="DzitalInfo Portal" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.heading}>Create Your Account</Text>
          <Text style={styles.sub}>Select your role to personalize your experience</Text>

          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, role === 'buyer' && styles.activeToggle]}
              onPress={() => setRole('buyer')}
            >
              <Text style={[styles.toggleText, role === 'buyer' && styles.activeText]}>Buyer / Tenant</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, role === 'owner' && styles.activeToggle]}
              onPress={() => setRole('owner')}
            >
              <Text style={[styles.toggleText, role === 'owner' && styles.activeText]}>Property Owner</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} placeholder="e.g. Rahul Sharma" placeholderTextColor="#94A3B8" />

          <Text style={styles.label}>Mobile Number</Text>
          <TextInput style={styles.input} placeholder="+91 98765 43210" keyboardType="phone-pad" placeholderTextColor="#94A3B8" />

          <Text style={styles.label}>Email Address</Text>
          <TextInput style={styles.input} placeholder="rahul@example.com" keyboardType="email-address" placeholderTextColor="#94A3B8" />

          <Text style={styles.label}>Password</Text>
          <TextInput style={styles.input} placeholder="••••••••" secureTextEntry placeholderTextColor="#94A3B8" />

          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/(user)/listings')}>
            <Text style={styles.primaryBtnText}>Send OTP & Continue</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.execLink} onPress={() => router.push('/(auth)/exec-kyc')}>
            <Text style={styles.execLinkText}>Are you a Field Executive / Agent? Register Here →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  content: { padding: 16 },
  card: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, ...Theme.shadow },
  heading: { fontSize: 20, fontWeight: '800', color: Theme.colors.text },
  sub: { fontSize: 13, color: Theme.colors.textMuted, marginTop: 4, marginBottom: 18 },
  toggleRow: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 10, padding: 4, marginBottom: 18 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  activeToggle: { backgroundColor: Theme.colors.primary },
  toggleText: { color: Theme.colors.textMuted, fontWeight: '600', fontSize: 13 },
  activeText: { color: '#FFF' },
  label: { fontSize: 12, fontWeight: '700', color: Theme.colors.text, marginBottom: 6 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 14 },
  primaryBtn: { backgroundColor: Theme.colors.primary, padding: 15, borderRadius: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 6 },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  execLink: { marginTop: 18, alignItems: 'center' },
  execLinkText: { color: Theme.colors.primary, fontSize: 13, fontWeight: '600' },
});

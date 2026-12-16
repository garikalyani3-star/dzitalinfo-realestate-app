import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

export default function ExecKycScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Executive Onboarding" subtitle="Agent & Field Verifier KYC" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.heading}>Partner & Executive Registration</Text>
          <TextInput style={styles.input} placeholder="Official Email Address" />
          <TextInput style={styles.input} placeholder="Phone Number" keyboardType="phone-pad" />
          <TextInput style={styles.input} placeholder="Employee ID / RERA Number" />

          <TouchableOpacity style={styles.docBox}>
            <Ionicons name="document-attach-outline" size={22} color={Theme.colors.primary} />
            <Text style={styles.docText}>Upload Government ID (Aadhaar / PAN)</Text>
            <Ionicons name="checkmark-circle" size={20} color={Theme.colors.accent} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.docBox}>
            <Ionicons name="ribbon-outline" size={22} color={Theme.colors.primary} />
            <Text style={styles.docText}>RERA License / Authorization</Text>
            <Ionicons name="checkmark-circle" size={20} color={Theme.colors.accent} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/(executive)/dashboard')}>
            <Text style={styles.primaryBtnText}>Submit KYC & Open Dashboard</Text>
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
  heading: { fontSize: 18, fontWeight: '800', color: Theme.colors.text, marginBottom: 16 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 10, padding: 12, marginBottom: 12 },
  docBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: Theme.colors.border, marginBottom: 12, backgroundColor: '#F8FAFC' },
  docText: { flex: 1, marginLeft: 10, fontSize: 13, fontWeight: '600', color: Theme.colors.text },
  primaryBtn: { backgroundColor: Theme.colors.secondary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});

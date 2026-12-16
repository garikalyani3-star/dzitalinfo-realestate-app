import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

export default function VerifyPropertyScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Header title="Field Verification" subtitle="GPS & Legal Audit" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.ownerText}>Owner: Sarah Miller (+91 91234 56789)</Text>

          <View style={styles.gpsBox}>
            <Ionicons name="navigate-circle" size={26} color={Theme.colors.accent} />
            <View style={{ marginLeft: 10 }}>
              <Text style={{ fontWeight: '700', color: Theme.colors.text }}>Live GPS Location Locked</Text>
              <Text style={{ fontSize: 12, color: Theme.colors.textMuted }}>18.1067° N, 83.3956° E • Verified On-Site</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Legal & Physical Audit Checklist</Text>
          {['Title Deed & Ownership Verified', 'Encumbrance Certificate Checked', 'Live Exterior & Interior Photos Captured'].map((item) => (
            <View key={item} style={styles.checkRow}>
              <Ionicons name="checkbox" size={20} color={Theme.colors.accent} />
              <Text style={styles.checkText}>{item}</Text>
            </View>
          ))}

          <TouchableOpacity
            style={styles.verifyBtn}
            onPress={() => Alert.alert('Verified!', 'Property approved and published as Verified Listing.')}
          >
            <Text style={styles.verifyBtnText}>Approve & Publish Verified Listing</Text>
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
  ownerText: { fontSize: 14, fontWeight: '700', color: Theme.colors.primary, marginBottom: 14 },
  gpsBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.accentLight, padding: 14, borderRadius: 12, marginBottom: 18 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Theme.colors.text, marginBottom: 12 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkText: { fontSize: 14, color: Theme.colors.text },
  verifyBtn: { backgroundColor: Theme.colors.accent, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 18 },
  verifyBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});

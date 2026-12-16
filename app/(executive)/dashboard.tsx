import React, { useState } from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

export default function ExecDashboard() {
  const [onDuty, setOnDuty] = useState(true);
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Executive Dashboard" subtitle="Senior Field Verifier" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusCard}>
          <View>
            <Text style={styles.execName}>Marcus Vance</Text>
            <Text style={styles.dutyText}>{onDuty ? '● Status: Online / On Field' : '○ Status: Offline'}</Text>
          </View>
          <Switch value={onDuty} onValueChange={setOnDuty} trackColor={{ true: Theme.colors.accent }} />
        </View>

        <View style={styles.statsGrid}>
          {[
            { label: 'Assigned Leads', val: '24', color: Theme.colors.primary },
            { label: 'Verified Homes', val: '142', color: Theme.colors.accent },
            { label: 'Pending Visits', val: '8', color: Theme.colors.warning },
            { label: 'My Closings', val: '19', color: '#8B5CF6' },
          ].map((stat) => (
            <View key={stat.label} style={styles.statBox}>
              <Text style={[styles.statVal, { color: stat.color }]}>{stat.val}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(executive)/verify-property')}>
          <Ionicons name="location" size={20} color="#FFF" />
          <Text style={styles.actionBtnText}>Start Field Property Verification</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  content: { padding: 16 },
  statusCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 18, borderRadius: 16, marginBottom: 16, ...Theme.shadow },
  execName: { fontSize: 18, fontWeight: '800', color: Theme.colors.text },
  dutyText: { fontSize: 13, fontWeight: '600', color: Theme.colors.accent, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 18 },
  statBox: { width: '48%', backgroundColor: '#FFF', padding: 18, borderRadius: 14, ...Theme.shadow },
  statVal: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, color: Theme.colors.textMuted, marginTop: 4, fontWeight: '600' },
  actionBtn: { backgroundColor: Theme.colors.primary, padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  actionBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});

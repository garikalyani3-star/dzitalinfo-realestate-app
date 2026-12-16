import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

const ASSIGNED = [
  { id: 'EST-8294', title: '2 BHK Luxury Condo', owner: 'Sarah Miller', leads: '7 Active Leads', status: 'Live' },
  { id: 'EST-8310', title: 'Commercial Office Space', owner: 'Kiran Rao', leads: '4 Active Leads', status: 'Pending Verify' },
];

export default function ManageListingsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Header title="Manage Listings" subtitle="Assigned Properties & Leads" />
      <FlatList
        data={ASSIGNED}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.idText}>{item.id}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>Owner: {item.owner} • {item.leads}</Text>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.btn}><Text style={styles.btnText}>Call Owner</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btn}><Text style={styles.btnText}>View Leads</Text></TouchableOpacity>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 14, ...Theme.shadow },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  idText: { fontSize: 12, fontWeight: '700', color: Theme.colors.textMuted },
  statusBadge: { backgroundColor: Theme.colors.accentLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { color: Theme.colors.accent, fontSize: 11, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '800', color: Theme.colors.text },
  meta: { fontSize: 13, color: Theme.colors.textMuted, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { flex: 1, backgroundColor: Theme.colors.primaryLight, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  btnText: { color: Theme.colors.primary, fontWeight: '700', fontSize: 12 },
});

import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

const PROPERTIES = [
  { id: '1', title: '3 BHK Luxury Apartment', loc: 'MVP Colony, Vizag', price: '₹85 Lakhs', specs: '3 BHK • 1,650 sq.ft', tag: 'Verified' },
  { id: '2', title: '4 BHK Independent Villa', loc: 'Madhurawada, Vizag', price: '₹1.45 Cr', specs: '4 BHK • 2,800 sq.ft', tag: 'Ready to Move' },
  { id: '3', title: '2 BHK Modern Flat', loc: 'Gajuwaka, Vizag', price: '₹48 Lakhs', specs: '2 BHK • 1,150 sq.ft', tag: 'Owner Listed' },
];

export default function ListingsScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Property Listings" subtitle="Browse Verified Homes" />
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#64748B" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search locality, BHK, or project..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.chipRow}>
        {['All', '2 BHK', '3 BHK', 'Villa', 'Verified'].map((chip) => (
          <TouchableOpacity
            key={chip}
            style={[styles.chip, filter === chip && styles.activeChip]}
            onPress={() => setFilter(chip)}
          >
            <Text style={[styles.chipText, filter === chip && styles.activeChipText]}>{chip}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={PROPERTIES}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={36} color="#94A3B8" />
              <View style={styles.badge}>
                <Ionicons name="checkmark-circle" size={14} color="#FFF" />
                <Text style={styles.badgeText}>{item.tag}</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <View style={styles.rowBetween}>
                <Text style={styles.price}>{item.price}</Text>
                <Ionicons name="heart-outline" size={22} color={Theme.colors.textMuted} />
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.loc}><Ionicons name="location-outline" size={13} /> {item.loc}</Text>
              <Text style={styles.specs}>{item.specs}</Text>
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.outlineBtn}>
                  <Text style={styles.outlineBtnText}>Schedule Visit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.solidBtn}>
                  <Text style={styles.solidBtnText}>Contact Owner</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', margin: 16, marginBottom: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: Theme.colors.border },
  searchInput: { flex: 1, paddingVertical: 12, marginLeft: 8, fontSize: 14 },
  chipRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: Theme.colors.border },
  activeChip: { backgroundColor: Theme.colors.primary, borderColor: Theme.colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Theme.colors.textMuted },
  activeChipText: { color: '#FFF' },
  card: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', ...Theme.shadow },
  imagePlaceholder: { height: 140, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Theme.colors.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 18, fontWeight: '800', color: Theme.colors.primary },
  title: { fontSize: 16, fontWeight: '700', color: Theme.colors.text, marginTop: 4 },
  loc: { fontSize: 13, color: Theme.colors.textMuted, marginTop: 2 },
  specs: { fontSize: 12, fontWeight: '600', color: Theme.colors.text, marginTop: 8, backgroundColor: '#F8FAFC', padding: 6, borderRadius: 6 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  outlineBtn: { flex: 1, borderWidth: 1, borderColor: Theme.colors.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  outlineBtnText: { color: Theme.colors.primary, fontWeight: '700', fontSize: 13 },
  solidBtn: { flex: 1, backgroundColor: Theme.colors.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  solidBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});

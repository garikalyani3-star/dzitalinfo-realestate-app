import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';
import { apiRequest, getUploadUrl } from '../../config/api';
import { ENDPOINTS } from '../../config/config';

interface PropertyItem {
  id: string | number;
  title?: string;
  category?: string;
  loc?: string;
  location?: string;
  price?: string | number;
  specs?: string;
  bhk?: string;
  area?: string | number;
  tag?: string;
  status?: string;
  image1?: string | null;
}

export default function ListingsScreen() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const fetchProperties = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      // Me GET PHP file name batti ENDPOINTS.PROPERTIES or ENDPOINTS.GET_PROPERTIES vaadandi
      const json = await apiRequest<any>(ENDPOINTS.PROPERTIES);

      if (json?.status === true || json?.success) {
        const list = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json.properties)
          ? json.properties
          : [];
        setProperties(list);
      } else {
        setErrorMsg(json?.message || 'Failed to load properties.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect to properties API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const filteredProperties = useMemo(() => {
    return properties.filter((item) => {
      const title = (item.title || item.category || '').toLowerCase();
      const loc = (item.loc || item.location || '').toLowerCase();
      const bhkText = (item.bhk || item.specs || '').toLowerCase();
      const tagText = (item.tag || item.status || '').toLowerCase();
      const q = search.trim().toLowerCase();

      const matchesSearch =
        !q || title.includes(q) || loc.includes(q) || bhkText.includes(q);

      if (!matchesSearch) return false;
      if (filter === 'All') return true;
      if (filter === '2 BHK') return bhkText.includes('2 bhk');
      if (filter === '3 BHK') return bhkText.includes('3 bhk');
      if (filter === 'Villa') return title.includes('villa') || bhkText.includes('villa');
      if (filter === 'Verified') return tagText.includes('verified');
      return true;
    });
  }, [properties, search, filter]);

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

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      ) : errorMsg ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchProperties}>
            <Text style={styles.solidBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredProperties}
          keyExtractor={(item, index) => String(item.id ?? index)}
          contentContainerStyle={{ padding: 16, gap: 14 }}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Text style={styles.emptyText}>No properties found.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const imageUrl = getUploadUrl(item.image1);
            const displayTitle = item.title || item.category || 'Property Listing';
            const displayLoc = item.loc || item.location || 'Location not specified';
            const displaySpecs =
              item.specs ||
              [item.bhk, item.area ? `${item.area} sq.ft` : null].filter(Boolean).join(' • ') ||
              'Details available';
            const displayTag = item.tag || item.status || 'Listed';

            return (
              <View style={styles.card}>
                <View style={styles.imagePlaceholder}>
                  {imageUrl ? (
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <Ionicons name="image-outline" size={36} color="#94A3B8" />
                  )}
                  <View style={styles.badge}>
                    <Ionicons name="checkmark-circle" size={14} color="#FFF" />
                    <Text style={styles.badgeText}>{displayTag}</Text>
                  </View>
                </View>
                <View style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.price}>{item.price ?? 'Price on Request'}</Text>
                    <Ionicons name="heart-outline" size={22} color={Theme.colors.textMuted} />
                  </View>
                  <Text style={styles.title}>{displayTitle}</Text>
                  <Text style={styles.loc}>
                    <Ionicons name="location-outline" size={13} /> {displayLoc}
                  </Text>
                  <Text style={styles.specs}>{displaySpecs}</Text>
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
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    margin: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, marginLeft: 8, fontSize: 14 },
  chipRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  activeChip: { backgroundColor: Theme.colors.primary, borderColor: Theme.colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Theme.colors.textMuted },
  activeChipText: { color: '#FFF' },
  centerState: { padding: 32, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#DC2626', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  emptyText: { color: Theme.colors.textMuted, fontSize: 14, fontWeight: '600' },
  retryBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  card: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', ...Theme.shadow },
  imagePlaceholder: {
    height: 140,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardImage: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 18, fontWeight: '800', color: Theme.colors.primary },
  title: { fontSize: 16, fontWeight: '700', color: Theme.colors.text, marginTop: 4 },
  loc: { fontSize: 13, color: Theme.colors.textMuted, marginTop: 2 },
  specs: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text,
    marginTop: 8,
    backgroundColor: '#F8FAFC',
    padding: 6,
    borderRadius: 6,
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  outlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  outlineBtnText: { color: Theme.colors.primary, fontWeight: '700', fontSize: 13 },
  solidBtn: {
    flex: 1,
    backgroundColor: Theme.colors.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  solidBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
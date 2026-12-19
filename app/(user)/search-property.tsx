import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';
import { apiRequest, getUploadUrl } from '../../config/api';
import { ENDPOINTS } from '../../config/config';

interface PropertyItem {
  id: number | string;
  category?: string | null;
  title?: string | null;
  location?: string | null;
  area?: string | null;
  nearby_location?: string | null;
  price?: string | number | null;
  image1?: string | null;
  uploaded_by?: string | null;
  status?: string | null;
  liked_by?: string | null;
  user_role?: string | null;
}

const getLoggedInUsername = (): string => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('loggedInUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.username) return String(parsed.username).trim().toLowerCase();
      }
    }
  } catch {
    // Ignore storage read error
  }
  return String((globalThis as any).__LOGGED_IN_USER__?.username || '').trim().toLowerCase();
};

export default function SearchPropertyScreen() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProperties = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`, { method: 'GET' });
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setProperties(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load properties');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  const me = getLoggedInUsername();

  const isLiked = (item: PropertyItem) =>
    String(item.liked_by || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .includes(me);

  const toggleLike = async (item: PropertyItem) => {
    const wasLiked = isLiked(item);
    setProperties((prev) =>
      prev.map((p) => {
        if (String(p.id) !== String(item.id)) return p;
        const list = String(p.liked_by || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const next = wasLiked ? list.filter((s) => s.toLowerCase() !== me) : [...list, me];
        return { ...p, liked_by: next.join(',') };
      })
    );
    try {
      const fd = new FormData();
      fd.append('action', 'like');
      fd.append('id', String(item.id));
      fd.append('username', me);
      await apiRequest<any>(ENDPOINTS.LIKE_PROPERTY, { method: 'POST', body: fd });
    } catch {
      loadProperties(true);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    properties.forEach((p) => {
      if (p.category) set.add(String(p.category).trim());
    });
    return Array.from(set);
  }, [properties]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return properties.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' ||
        String(item.category || '').toLowerCase() === selectedCategory.toLowerCase();
      if (!matchesCat) return false;
      if (!q) return true;

      const haystack = [
        item.title,
        item.category,
        item.location,
        item.area,
        item.nearby_location,
        item.uploaded_by,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [properties, searchText, selectedCategory]);

  const renderCard = ({ item }: { item: PropertyItem }) => {
    const imgUrl = item.image1 ? getUploadUrl(String(item.image1).replace(/\\/g, '/')) : '';
    const liked = isLiked(item);
    return (
      <View style={styles.card}>
        {imgUrl ? (
          <Image source={{ uri: imgUrl }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.noImg]}>
            <Ionicons name="home-outline" size={28} color="#94A3B8" />
          </View>
        )}
        <View style={styles.cardBody}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { flex: 1 }]} numberOfLines={1}>
              {item.title || 'Untitled Property'}
            </Text>
            <TouchableOpacity onPress={() => toggleLike(item)}>
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={22}
                color={liked ? '#EF4444' : '#94A3B8'}
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.meta}>
            {item.category || '-'} • {item.location || '-'}
            {item.area ? ` (${item.area})` : ''}
          </Text>
          <View style={styles.row}>
            <Text style={styles.price}>₹ {item.price ?? 'N/A'}</Text>
                       {item.uploaded_by ? (
              <Text style={styles.by}>
                By: {item.uploaded_by}
                {item.user_role ? ` (${item.user_role})` : ''}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Search Property" subtitle={`${filtered.length} properties found`} />

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#64748B" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search title, location, area, uploaded by..."
          value={searchText}
          onChangeText={setSearchText}
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')}>
            <Ionicons name="close-circle" size={18} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.chipsWrap}>
        {categories.map((item) => {
          const active = item === selectedCategory;
          return (
            <TouchableOpacity
              key={item}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelectedCategory(item)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={Theme.colors.primary} />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadProperties()}>
            <Text style={{ color: '#FFF', fontWeight: '700' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          extraData={properties}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderCard}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadProperties(true)} />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: Theme.colors.textMuted }}>No matching properties found.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: Theme.colors.text },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    minHeight: 34,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Theme.colors.primary },
  chipText: { color: '#0F172A', fontWeight: '600', fontSize: 12 },
  chipTextActive: { color: '#FFF' },
  list: { padding: 16, gap: 12 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  thumb: { width: 105, height: 105 },
  noImg: { backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, padding: 10, justifyContent: 'space-between' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: Theme.colors.text },
  meta: { fontSize: 12, color: Theme.colors.textMuted },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 14, fontWeight: '800', color: Theme.colors.primary },
  by: { fontSize: 11, color: '#64748B' },
  center: { alignItems: 'center', marginTop: 40, gap: 10 },
  errorText: { color: '#DC2626', fontWeight: '600' },
  retryBtn: { backgroundColor: Theme.colors.primary, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 8 },
});
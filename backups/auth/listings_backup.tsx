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

export interface PropertyItem {
  id: number | string;
  category?: string | null;
  title?: string | null;
  location?: string | null;
  price?: string | number | null;
  area?: string | null;
  nearby_location?: string | null;
  shortDesc?: string | null;
  fullDesc?: string | null;
  amenities?: string | null;
  image1?: string | null;
  image2?: string | null;
  image3?: string | null;
  created_at?: string | null;
  units_of_measure?: string | null;
  total_units?: string | number | null;
  per_unit_value?: string | number | null;
  jr_exe_commission?: string | number | null;
  sr_exe_commission?: string | number | null;
  team_lead_commission?: string | number | null;
  sr_team_lead_commission?: string | number | null;
  company_team_lead_commission?: string | number | null;
   uploaded_by?: string | null;
   user_role?: string | null;
   liked_by?: string | null;
   liked_by_with_role?: string | null;
}
interface LoggedInUser {
  username: string;
  role: string;
}

const getLoggedInUser = (): LoggedInUser => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('loggedInUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          username: String(parsed?.username || '').trim().toLowerCase(),
          role: String(parsed?.role || '').trim().toLowerCase(),
        };
      }
    }
  } catch {
    // Ignore storage read error
  }
  const gUser = (globalThis as any).__LOGGED_IN_USER__;
  return {
    username: String(gUser?.username || '').trim().toLowerCase(),
    role: String(gUser?.role || '').trim().toLowerCase(),
  };
};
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

      const json = await apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`);

      if (json?.status === true && Array.isArray(json.data)) {
        setProperties(json.data);
      } else if (Array.isArray(json?.data)) {
        setProperties(json.data);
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
  const { username: me, role } = getLoggedInUser();
  const isAdmin = role === 'admin';
  const q = search.trim().toLowerCase();

  return properties.filter((item) => {
    const owner =
      isAdmin ||
      (Boolean(me) && String(item.uploaded_by || '').trim().toLowerCase() === me);

    const hasLikes =
      String(item.liked_by || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean).length > 0;

    if (!owner || !hasLikes) return false;

    const title = (item.title || '').toLowerCase();
    const category = (item.category || '').toLowerCase();
    const location = (item.location || '').toLowerCase();
    const area = (item.area || '').toLowerCase();
    const amenities = (item.amenities || '').toLowerCase();

    const matchesSearch =
      !q ||
      title.includes(q) ||
      category.includes(q) ||
      location.includes(q) ||
      area.includes(q) ||
      amenities.includes(q);

    if (!matchesSearch) return false;
    if (filter === 'All') return true;
    if (filter === 'Plots') return category.includes('plot');
    if (filter === 'Srikakulam') return location.includes('srikakulam');
    if (filter === 'Vishakapatnam')
      return location.includes('vishakapatnam') || location.includes('visakhapatnam');
    return true;
  });
}, [properties, search, filter]);
  return (
    <SafeAreaView style={styles.container}>
      <Header
  title="My Leads"
  subtitle={
    getLoggedInUser().role === 'admin'
      ? 'All liked property leads'
      : 'Liked leads on properties uploaded by you'
  }
/>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#64748B" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search title, locality, city, or amenities..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.chipRow}>
        {['All', 'Plots', 'Srikakulam', 'Vishakapatnam'].map((chip) => (
          <TouchableOpacity
            key={chip}
            style={[styles.chip, filter === chip && styles.activeChip]}
            onPress={() => setFilter(chip)}
          >
            <Text style={[styles.chipText, filter === chip && styles.activeChipText]}>
              {chip}
            </Text>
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
              <Text style={styles.emptyText}>No leads found.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const rawImage = item.image1 ? item.image1.replace(/\\/g, '/') : '';
            const imageUrl = getUploadUrl(rawImage);
            const displayTitle = item.title || 'Property Listing';
            const displayCategory = item.category || 'General';
            const displayLocation = [item.area, item.location]
              .filter(Boolean)
              .join(', ');
            const displayPrice =
              item.price !== undefined && item.price !== null && item.price !== ''
                ? `₹${item.price}`
                : 'Price on Request';

            const unitsSummary = [
              item.total_units ? `${item.total_units} ${item.units_of_measure || ''}`.trim() : null,
              item.per_unit_value ? `₹${item.per_unit_value}/${item.units_of_measure || 'unit'}` : null,
            ]
              .filter(Boolean)
              .join(' • ');

            const descText = item.shortDesc || item.fullDesc || '';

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
                    <Ionicons name="layers-outline" size={13} color="#FFF" />
                    <Text style={styles.badgeText}>{displayCategory}</Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.price}>{displayPrice}</Text>
                    <Ionicons name="heart-outline" size={22} color={Theme.colors.textMuted} />
                  </View>

                  <Text style={styles.title}>{displayTitle}</Text>

                  {displayLocation ? (
                    <Text style={styles.loc}>
                      <Ionicons name="location-outline" size={13} /> {displayLocation}
                    </Text>
                  ) : null}

                  {unitsSummary ? (
                    <Text style={styles.specs}>{unitsSummary}</Text>
                  ) : null}
                 {(item.liked_by_with_role || item.liked_by) ? (
  <Text style={styles.metaLine}>
    Liked by: {item.liked_by_with_role || item.liked_by}
  </Text>
) : null}
{getLoggedInUser().role === 'admin' && (item.uploaded_by || item.user_role) ? (
  <Text style={styles.metaLine}>
    Uploaded by: {item.uploaded_by || 'unknown'}
    {item.user_role ? ` (${item.user_role})` : ''}
  </Text>
) : null}
                  {item.amenities ? (
                    <Text style={styles.metaLine}>Amenities: {item.amenities}</Text>
                  ) : null}

                  {descText ? (
                    <Text style={styles.metaLine} numberOfLines={2}>
                      Notes: {descText}
                    </Text>
                  ) : null}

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
  chipRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 6, flexWrap: 'wrap' },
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
  metaLine: {
    fontSize: 12,
    color: Theme.colors.textMuted,
    marginTop: 6,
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
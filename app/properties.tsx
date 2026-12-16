import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export type Property = {
  id: number | string;
  category: string;
  title: string;
  location: string;
  price: number | string;
  area?: string;
  nearby_location?: string;
  shortDesc?: string;
  fullDesc?: string;
  amenities?: string;
  image1?: string;
  units_of_measure?: string;
  total_units?: number | string;
  per_unit_value?: number | string;
  created_at?: string;
};

const CATEGORIES = ['All', 'Plot', 'Apartment', 'Commercial'];

export default function PropertiesScreen() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadProperties = async (category: string) => {
    setLoading(true);
    setError(null);
    try {
      // Replace this fetch with your config/api.ts helper + config/config.ts endpoint
      const query =
        category && category !== 'All'
          ? `?category=${encodeURIComponent(category)}`
          : '';
      const response = await fetch(`YOUR_PROPERTIES_API_URL${query}`);
      const json = await response.json();

      if (!response.ok || !json.status) {
        throw new Error(json.message || 'Failed to load properties');
      }

      setProperties(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setError(err?.message || 'Unable to fetch properties');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties(selectedCategory);
  }, [selectedCategory]);

  const renderPropertyCard = ({ item }: { item: Property }) => {
    const imageUri = item.image1
      ? item.image1.startsWith('http')
        ? item.image1
        : `YOUR_API_BASE_URL/${item.image1.replace(/^\/+/, '')}`
      : undefined;

    return (
      <View style={styles.card}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
        ) : null}
        <View style={styles.cardBody}>
          <Text style={styles.category}>{item.category}</Text>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.location}>
            {item.location}
            {item.nearby_location ? ` · Near ${item.nearby_location}` : ''}
          </Text>
          <Text style={styles.price}>₹{Number(item.price || 0).toLocaleString()}</Text>
          {item.area ? (
            <Text style={styles.meta}>
              Area: {item.area}
              {item.units_of_measure ? ` (${item.units_of_measure})` : ''}
            </Text>
          ) : null}
          {item.shortDesc ? (
            <Text style={styles.desc} numberOfLines={2}>
              {item.shortDesc}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.chip, active && styles.activeChip]}
            >
              <Text style={[styles.chipText, active && styles.activeChipText]}>{cat}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" style={styles.center} />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => loadProperties(selectedCategory)}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={properties}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderPropertyCard}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No properties found.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  activeChip: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  activeChipText: { color: '#ffffff' },
  listContent: { gap: 12, paddingBottom: 24 },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  image: { width: '100%', height: 180 },
  cardBody: { padding: 12, gap: 4 },
  category: { fontSize: 12, fontWeight: '700', color: '#2563eb' },
  title: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  location: { fontSize: 13, color: '#475569' },
  price: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  meta: { fontSize: 12, color: '#64748b' },
  desc: { fontSize: 13, color: '#334155', marginTop: 4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { color: '#ffffff', fontWeight: '600' },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 24 },
});
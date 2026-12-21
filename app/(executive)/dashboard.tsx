import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';
import { apiRequest } from '../../config/api';
import { ENDPOINTS } from '../../config/config';

interface LoggedInUser {
  username: string;
  role: string;
  mobile?: string;
}

const getLoggedInUser = (): LoggedInUser => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('loggedInUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          username: String(parsed?.username || '').trim(),
          role: String(parsed?.role || '').trim().toLowerCase(),
          mobile: String(parsed?.mobile || '').trim(),
        };
      }
    }
  } catch {
    // Ignore storage read error
  }
  const gUser = (globalThis as any).__LOGGED_IN_USER__;
  return {
    username: String(gUser?.username || '').trim(),
    role: String(gUser?.role || '').trim().toLowerCase(),
    mobile: String(gUser?.mobile || '').trim(),
  };
};

const extractArray = (res: any): any[] => {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.users)) return res.users;
  if (Array.isArray(res?.properties)) return res.properties;
  if (Array.isArray(res?.visits)) return res.visits;
  if (Array.isArray(res)) return res;
  return [];
};

export default function ExecDashboard() {
  const [onDuty, setOnDuty] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [counts, setCounts] = useState({
    admins: 0,
    users: 0,
    executives: 0,
    staff: 0,
    properties: 0,
    leads: 0,
  });

  const router = useRouter();
  const currentUser = getLoggedInUser();
  const role = currentUser.role || 'user';
  const usernameLower = currentUser.username.toLowerCase();
  const isAdmin = role === 'admin';

  const loadCounts = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const requests: Promise<any>[] = [
        apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`, { method: 'GET' }).catch(() => []),
        apiRequest<any>(ENDPOINTS?.VISITS || '/visits.php', { method: 'GET' }).catch(() => []),
      ];

      if (isAdmin) {
        const usersEndpoint = ENDPOINTS.ADMIN_USERS || '/users.php';
        requests.push(apiRequest<any>(usersEndpoint, { method: 'GET' }).catch(() => []));
      }

      const [propRes, visitRes, usersRes] = await Promise.all(requests);

      const allProperties = extractArray(propRes);
      const allVisits = extractArray(visitRes);
      const allUsers = isAdmin ? extractArray(usersRes) : [];

      // Property counts
      const propertyMap = new Map<string, any>();
      allProperties.forEach((p) => {
        if (p?.id !== undefined && p?.id !== null) {
          propertyMap.set(String(p.id), p);
        }
      });

      const visibleProperties = isAdmin
        ? allProperties
        : allProperties.filter((p) => {
            const uploader = String(p?.uploaded_by || p?.created_by || p?.user_name || '')
              .trim()
              .toLowerCase();
            return Boolean(usernameLower) && uploader === usernameLower;
          });

      // Lead / visit counts
      const visibleLeads = isAdmin
        ? allVisits
        : allVisits.filter((v) => {
            const prop = propertyMap.get(String(v?.property_id));
            if (!prop) return false;
            const uploader = String(prop?.uploaded_by || prop?.created_by || prop?.user_name || '')
              .trim()
              .toLowerCase();
            return Boolean(usernameLower) && uploader === usernameLower;
          });

      // Role counts (Admin only)
      let admins = 0;
      let users = 0;
      let executives = 0;
      let staff = 0;

      if (isAdmin) {
        allUsers.forEach((u) => {
          const r = String(u?.role || '').trim().toLowerCase();
          if (r === 'admin') admins += 1;
          else if (r === 'executive') executives += 1;
          else if (r === 'staff') staff += 1;
          else users += 1;
        });
      }

      setCounts({
        admins,
        users,
        executives,
        staff,
        properties: visibleProperties.length,
        leads: visibleLeads.length,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCounts();
  }, []);

  const cards = isAdmin
    ? [
        { label: 'Admins', val: counts.admins, color: '#DC2626', route: '/(user)/users' },
        { label: 'Users', val: counts.users, color: '#2563EB', route: '/(user)/users' },
        { label: 'Executives', val: counts.executives, color: '#7C3AED', route: '/(user)/users' },
        { label: 'Staff', val: counts.staff, color: '#D97706', route: '/(user)/users' },
        {
          label: 'Search Properties',
          val: counts.properties,
          color: Theme.colors.accent,
          route: '/(user)/search-property',
        },
        { label: 'My Leads', val: counts.leads, color: Theme.colors.primary, route: '/(user)/listings' },
      ]
    : [
        {
          label: 'My Properties',
          val: counts.properties,
          color: Theme.colors.accent,
          route: '/(user)/add-property',
        },
        { label: 'My Leads', val: counts.leads, color: Theme.colors.primary, route: '/(user)/listings' },
      ];

  const roleLabel = role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User';

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={isAdmin ? 'Admin Dashboard' : `${roleLabel} Dashboard`}
        subtitle={currentUser.username || 'Welcome'}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadCounts(true)} />}
      >
        <View style={styles.statusCard}>
          <View>
            <Text style={styles.execName}>{currentUser.username || 'dzitalinfo'}</Text>
            <Text style={styles.dutyText}>
              {onDuty ? `● ${roleLabel} • Online / On Field` : `○ ${roleLabel} • Offline`}
            </Text>
          </View>
          <Switch value={onDuty} onValueChange={setOnDuty} trackColor={{ true: Theme.colors.accent }} />
        </View>

        {loading ? (
          <ActivityIndicator style={{ marginVertical: 30 }} size="large" color={Theme.colors.primary} />
        ) : (
          <View style={styles.statsGrid}>
            {cards.map((stat) => (
              <TouchableOpacity
                key={stat.label}
                style={styles.statBox}
                onPress={() => router.push(stat.route as any)}
              >
                <Text style={[styles.statVal, { color: stat.color }]}>{stat.val}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(executive)/verify-property')}
        >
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
  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 18,
    borderRadius: 16,
    marginBottom: 16,
    ...Theme.shadow,
  },
  execName: { fontSize: 18, fontWeight: '800', color: Theme.colors.text },
  dutyText: { fontSize: 13, fontWeight: '600', color: Theme.colors.accent, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 18 },
  statBox: { width: '48%', backgroundColor: '#FFF', padding: 18, borderRadius: 14, ...Theme.shadow },
  statVal: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, color: Theme.colors.textMuted, marginTop: 4, fontWeight: '600' },
  actionBtn: {
    backgroundColor: Theme.colors.primary,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});
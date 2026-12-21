import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  RefreshControl,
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
  created_at?: string | null;
  uploaded_by?: string | null;
  uploaded_by_mobile?: string | null;
  owner_mobile?: string | null;
  mobile?: string | null;
  user_role?: string | null;
  liked_by?: string | null;
  liked_by_with_role?: string | null;
  visit_date?: string | null;
  visit_time?: string | null;
  remarks?: string | null;
}

export interface VisitRecord {
  id?: number | string;
  property_id: number | string;
  visit_date?: string | null;
  visit_time?: string | null;
  details?: string | null;
  user_name?: string | null;
  mobile_number?: string | null;
  created_at?: string | null;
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

const toSafeText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
};

// Parses "Visit: 2026-12-20 10:30 AM - notes" stored in remarks
const parseVisitFromRemark = (remarkText: string) => {
  const match = remarkText.match(
    /Visit:\s*(\d{4}-\d{2}-\d{2})\s+([0-9]{1,2}:[0-9]{2}\s*(?:AM|PM)?)(?:\s*-\s*(.*))?/i
  );
  if (!match) return null;
  return {
    visit_date: match[1]?.trim() || '',
    visit_time: match[2]?.trim() || '',
    details: match[3]?.trim() || '',
  };
};

export default function ListingsScreen() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const currentUser = getLoggedInUser();
  const isAdmin = currentUser.role === 'admin';

  const fetchData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      const [propRes, visitRes] = await Promise.all([
        apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`, { method: 'GET' }),
        apiRequest<any>(ENDPOINTS?.VISITS || '/visits.php', { method: 'GET' }).catch(() => null),
      ]);

      const propList: PropertyItem[] = Array.isArray(propRes?.data)
        ? propRes.data
        : Array.isArray(propRes)
        ? propRes
        : [];

      const visitList: VisitRecord[] = Array.isArray(visitRes?.data)
        ? visitRes.data
        : Array.isArray(visitRes?.visits)
        ? visitRes.visits
        : Array.isArray(visitRes)
        ? visitRes
        : [];

      if (propRes?.status === false && propList.length === 0) {
        setErrorMsg(propRes?.message || 'Failed to load properties.');
      } else {
        setProperties(propList);
      }
      setVisits(visitList);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect to properties API.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

   const rows = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();

    const propertyMap = new Map<string, PropertyItem>();
    properties.forEach((p) => {
      if (p?.id !== undefined && p?.id !== null) {
        propertyMap.set(String(p.id), p);
      }
    });

    const visitRows = visits
      .map((visit, idx) => {
        const property = propertyMap.get(String(visit.property_id));
        if (!property) return null;

        const uploader = toSafeText(property.uploaded_by).toLowerCase();
        const ownerAllowed =
          isAdmin || (Boolean(currentUser.username) && uploader === currentUser.username);
        if (!ownerAllowed) return null;

        const visitYmd = toSafeText(visit?.visit_date || property.visit_date).slice(0, 10);
        if (appliedFromDate && (!visitYmd || visitYmd < appliedFromDate)) return null;
        if (appliedToDate && (!visitYmd || visitYmd > appliedToDate)) return null;

        if (q) {
          const matched = [
            property.title,
            property.category,
            property.location,
            property.area,
            property.uploaded_by,
            property.remarks,
            visit.user_name,
            visit.mobile_number,
            visit.details,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q);
          if (!matched) return null;
        }

        return {
          rowKey: `visit-${visit.id ?? visit.property_id}-${idx}`,
          property,
          visit,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const visitedIds = new Set(visits.map((v) => String(v.property_id)));
    const mobileLeadRows = properties
      .filter((p) => {
        const idStr = String(p.id);
        if (visitedIds.has(idStr)) return false;
        const remark = toSafeText(p.remarks).toLowerCase();
        if (!remark.includes('by visit mobile')) return false;

        const uploader = toSafeText(p.uploaded_by).toLowerCase();
        const ownerAllowed =
          isAdmin || (Boolean(currentUser.username) && uploader === currentUser.username);
        if (!ownerAllowed) return false;

        if (q) {
          const matched = [p.title, p.category, p.location, p.area, p.uploaded_by, p.remarks]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q);
          if (!matched) return false;
        }
        return true;
      })
      .map((property) => ({
        rowKey: `mobile-${property.id}`,
        property,
        visit: {
          property_id: property.id,
          user_name: property.uploaded_by || '-',
          mobile_number:
            property.uploaded_by_mobile || property.owner_mobile || property.mobile || 'Not available',
          details: property.remarks || '',
        } as VisitRecord,
      }));

    return [...mobileLeadRows, ...visitRows];
  }, [
    properties,
    visits,
    appliedSearch,
    appliedFromDate,
    appliedToDate,
    isAdmin,
    currentUser.username,
  ]);
  return (
    <SafeAreaView style={styles.container}>
           <Header
        title="My Leads"
        subtitle={
          isAdmin
            ? `All scheduled visits (${rows.length}) • Admin`
            : `Your leads (${rows.length})`
        }
      />

      <View style={styles.filterBar}>
        <View style={styles.dateBox}>
          <Text style={styles.dateLabel}>From</Text>
          <TextInput
            style={styles.dateInput}
            placeholder="YYYY-MM-DD"
            value={fromDate}
            onChangeText={setFromDate}
          />
        </View>

        <View style={styles.dateBox}>
          <Text style={styles.dateLabel}>To</Text>
          <TextInput
            style={styles.dateInput}
            placeholder="YYYY-MM-DD"
            value={toDate}
            onChangeText={setToDate}
          />
        </View>

        <View style={styles.inlineSearchBox}>
          <Ionicons name="search" size={16} color="#64748B" />
          <TextInput
            style={styles.inlineSearchInput}
            placeholder="Search..."
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={() => {
            setAppliedFromDate(fromDate.trim());
            setAppliedToDate(toDate.trim());
            setAppliedSearch(search.trim());
          }}
        >
          <Text style={styles.solidBtnText}>Search</Text>
        </TouchableOpacity>

        {fromDate || toDate || search || appliedFromDate || appliedToDate || appliedSearch ? (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => {
              setFromDate('');
              setToDate('');
              setSearch('');
              setAppliedFromDate('');
              setAppliedToDate('');
              setAppliedSearch('');
            }}
          >
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      ) : errorMsg ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchData()}>
            <Text style={styles.solidBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.verticalScroll}
          contentContainerStyle={styles.verticalContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchData(true)} />
          }
        >
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator
            contentContainerStyle={styles.tableWrap}
          >
            <View style={styles.table}>
                            <View style={[styles.row, styles.headerRow]}>
                <Text style={[styles.cell, styles.colSno, styles.headerText]}>S.No</Text>
                <Text style={[styles.cell, styles.colVisit, styles.headerText]}>Visit Date & Time</Text>
                <Text style={[styles.cell, styles.colBooked, styles.headerText]}>User Name & Mobile</Text>
                <Text style={[styles.cell, styles.colProp, styles.headerText]}>Property Details</Text>
                <Text style={[styles.cell, styles.colDetails, styles.headerText]}>Remarks</Text>
              </View>

              {rows.length === 0 ? (
                <View style={styles.centerState}>
                  <Text style={styles.emptyText}>No scheduled visits yet.</Text>
                </View>
              ) : (
                rows.map(({ rowKey, property, visit }, idx) => {
                  const rawImage = property.image1 ? property.image1.replace(/\\/g, '/') : '';
                  const imageUrl = rawImage ? getUploadUrl(rawImage) : '';
                  const remarkRaw = toSafeText(property.remarks);
                  const parsedRemarkVisit = parseVisitFromRemark(remarkRaw);

                  const visitDate =
                    toSafeText(visit?.visit_date || property.visit_date) ||
                    parsedRemarkVisit?.visit_date ||
                    '';
                  const visitTime =
                    toSafeText(visit?.visit_time || property.visit_time) ||
                    parsedRemarkVisit?.visit_time ||
                    '';

                  const visitDateTime =
                    [visitDate, visitTime].filter(Boolean).join(' ') || 'Not scheduled';

                  const remarksOrNotes =
                    remarkRaw ||
                    (visit?.details
                      ? `${toSafeText(visit.details)} - by schedule visit`
                      : visit?.mobile_number
                      ? `by visit mobile: ${toSafeText(visit.mobile_number)}`
                      : '-');

                                   return (
                    <View key={rowKey} style={styles.row}>
                      <Text style={[styles.cell, styles.colSno]}>{idx + 1}</Text>

                      <Text style={[styles.cell, styles.colVisit, styles.primaryText]}>
                        {visitDateTime}
                      </Text>

                                            <View style={[styles.cell, styles.colBooked]}>
                        <Text style={styles.primaryText}>{toSafeText(visit?.user_name, '-')}</Text>
                        <Text style={styles.subText}>{toSafeText(visit?.mobile_number, 'Not available')}</Text>
                      </View>

                      <View style={[styles.cell, styles.colProp, styles.propCell]}>
                        {imageUrl ? (
                          <Image source={{ uri: imageUrl }} style={styles.thumb} resizeMode="cover" />
                        ) : (
                          <View style={[styles.thumb, styles.noImg]}>
                            <Ionicons name="home-outline" size={18} color="#94A3B8" />
                          </View>
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.primaryText} numberOfLines={1}>
                            {toSafeText(property.title, 'Property')}
                          </Text>
                          <Text style={styles.subText}>
                            {toSafeText(property.category, '-')} • {toSafeText(property.location, '-')}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.cell, styles.colDetails]}>
  <Text style={styles.primaryText} numberOfLines={2}>
    {remarksOrNotes}
  </Text>
  {remarkRaw && !remarkRaw.toLowerCase().includes('by visit mobile') && visit?.mobile_number ? (
    <Text style={styles.subText}>by visit mobile: {toSafeText(visit.mobile_number)}</Text>
  ) : null}
</View>
                    </View>
                  );
                               })
              )}
            </View>
          </ScrollView>
        </ScrollView>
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
  searchInput: { flex: 1, paddingVertical: 11, marginLeft: 8, fontSize: 14 },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
  },
  dateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  dateLabel: { fontSize: 12, fontWeight: '700', color: '#334155' },
  dateInput: { width: 105, paddingVertical: 8, fontSize: 12, color: Theme.colors.text },
  inlineSearchBox: {
    flex: 1,
    minWidth: 160,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  inlineSearchInput: { flex: 1, paddingVertical: 8, fontSize: 13, color: Theme.colors.text },
  submitBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  clearBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  clearBtnText: { color: '#0F172A', fontWeight: '700', fontSize: 12 },
  chipRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 10, flexWrap: 'wrap' },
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
  verticalScroll: { flex: 1 },
  verticalContent: { flexGrow: 1, paddingBottom: 24 },
  tableWrap: { paddingHorizontal: 16, flexGrow: 1 },
  table: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    overflow: 'hidden',
    width: 960,
  },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', alignItems: 'center' },
  headerRow: { backgroundColor: Theme.colors.primary },
  headerText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  cell: { padding: 10, justifyContent: 'center', flexShrink: 0 },
  colSno: { width: 70 },
  colProp: { width: 290 },
  colUploader: { width: 180 },
  colBooked: { width: 190 },
  colVisit: { width: 190 },
  colDetails: { width: 220 },
  propCell: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 52, height: 52, borderRadius: 8 },
  noImg: { backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 13, fontWeight: '700', color: Theme.colors.text },
  subText: { fontSize: 12, color: Theme.colors.textMuted, marginTop: 2 },
  centerState: { padding: 32, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#DC2626', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  emptyText: { color: Theme.colors.textMuted, fontSize: 14, fontWeight: '600' },
  retryBtn: { backgroundColor: Theme.colors.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  solidBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
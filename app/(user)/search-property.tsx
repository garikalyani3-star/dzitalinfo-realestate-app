import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Modal,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Platform,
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
  uploaded_by_name?: string | null;
  uploaded_by_mobile?: string | null;
  owner_mobile?: string | null;
  mobile?: string | null;
  contact_number?: string | null;
  created_at?: string | null;
  status?: string | null;
  liked_by?: string | null;
  user_role?: string | null;
  remarks?: string | null;
}

const TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '10:30 AM',
  '11:30 AM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
  '06:00 PM',
];

const toSafeText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
};
const getLoggedInUser = () => {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem('loggedInUser') : null;
    if (raw) {
      const p = JSON.parse(raw);
      return {
        username: String(p?.username || '').trim(),
        role: String(p?.role || '').trim(),
        mobile: String(p?.mobile || '').trim(),
      };
    }
  } catch {}
  const g = (globalThis as any).__LOGGED_IN_USER__;
  return {
    username: String(g?.username || '').trim(),
    role: String(g?.role || '').trim(),
    mobile: String(g?.mobile || '').trim(),
  };
};
const toYmd = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatUploadedBy = (item: PropertyItem): string => {
  const by = toSafeText(item.uploaded_by) || toSafeText(item.uploaded_by_name);
  const role = toSafeText(item.user_role);
  if (!by) return 'Owner';
  if (role && !by.toLowerCase().includes(`(${role.toLowerCase()})`)) {
    return `${by} (${role})`;
  }
  return by;
};

const formatMobile = (item: PropertyItem): string =>
  toSafeText(
    item.uploaded_by_mobile ||
      item.owner_mobile ||
      item.contact_number ||
      item.mobile,
    'Not available'
  );

export default function SearchPropertyScreen() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [savingRemarkId, setSavingRemarkId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Large image modal
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('Property Photo');

  // Verify Mobile modal
  const [verifyItem, setVerifyItem] = useState<PropertyItem | null>(null);

  // Schedule Visit modal
  const [visitItem, setVisitItem] = useState<PropertyItem | null>(null);
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [visitDetails, setVisitDetails] = useState('');
  const [submittingVisit, setSubmittingVisit] = useState(false);

  // Mini calendar state
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const loadProperties = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`, {
        method: 'GET',
      });
      const list: PropertyItem[] = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];

      setProperties(list);

      const initialRemarks: Record<string, string> = {};
      list.forEach((p) => {
        initialRemarks[String(p.id)] = toSafeText(p.remarks);
      });
      setRemarksMap(initialRemarks);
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
        item.user_role,
        remarksMap[String(item.id)] || '',
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [properties, searchText, selectedCategory, remarksMap]);

  const handleSaveRemark = async (item: PropertyItem) => {
    const key = String(item.id);
    const value = toSafeText(remarksMap[key]);
    try {
      setSavingRemarkId(key);
      setFeedback(null);
      await apiRequest('/properties.php', {
        method: 'POST',
        body: {
          action: 'update_remark',
          property_id: item.id,
          remarks: value,
        },
      }).catch(() => null);

      setProperties((prev) =>
        prev.map((p) => (String(p.id) === key ? { ...p, remarks: value } : p))
      );
      setFeedback(`Remark saved for ${toSafeText(item.title, `#${key}`)}.`);
    } finally {
      setSavingRemarkId(null);
    }
  };

  const openScheduleVisit = (item: PropertyItem) => {
    const now = new Date();
    setVisitItem(item);
    setVisitDate(toYmd(now));
    setVisitTime('10:30 AM');
    setVisitDetails('');
    setShowCalendarPicker(false);
    setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setFeedback(null);
  };

  const handleSubmitVisit = async () => {
    if (!visitItem) return;
    if (!visitDate.trim() || !visitTime.trim()) {
      setFeedback('Please enter both Visit Date and Visit Time.');
      return;
    }
    try {
      setSubmittingVisit(true);
            const me = getLoggedInUser();
      const res: any = await apiRequest('/visits.php', {
        method: 'POST',
        body: {
          action: 'schedule_visit',
          property_id: visitItem.id,
          visit_date: visitDate.trim(),
          visit_time: visitTime.trim(),
          details: visitDetails.trim(),
          user_name: me.username,
          mobile_number: me.mobile,
          uploaded_by: visitItem.uploaded_by || '',
        },
      });
      if (res?.success === false || res?.status === false) {
        setFeedback(res?.message || res?.error || 'Failed to schedule visit.');
        return;
      }

      const key = String(visitItem.id);
      const summary = `Visit: ${visitDate.trim()} ${visitTime.trim()}${
        visitDetails.trim() ? ` - ${visitDetails.trim()}` : ''
      }`;
      setRemarksMap((prev) => ({ ...prev, [key]: summary }));
      setProperties((prev) =>
        prev.map((p) => (String(p.id) === key ? { ...p, remarks: summary } : p))
      );
      setFeedback(`Visit scheduled for ${toSafeText(visitItem.title, `#${key}`)}.`);
            setVisitItem(null);
      setShowCalendarPicker(false);
    } catch (e: any) {
      setFeedback(e?.message || 'Failed to schedule visit.');
    } finally {
      setSubmittingVisit(false);
    }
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

      {feedback ? <Text style={styles.feedbackText}>{feedback}</Text> : null}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={Theme.colors.primary} />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadProperties()}>
            <Text style={styles.btnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          horizontal
          contentContainerStyle={styles.tableWrap}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadProperties(true)} />
          }
        >
          <View style={styles.table}>
            <View style={[styles.row, styles.headerRow]}>
              <Text style={[styles.cell, styles.colSno, styles.headerText]}>S.No</Text>
              <Text style={[styles.cell, styles.colDate, styles.headerText]}>Date Time</Text>
              <Text style={[styles.cell, styles.colNameMobile, styles.headerText]}>
                Name & Mobile
              </Text>
              <Text style={[styles.cell, styles.colDetails, styles.headerText]}>
                Property Details
              </Text>
              <Text style={[styles.cell, styles.colPurpose, styles.headerText]}>Purpose</Text>
              <Text style={[styles.cell, styles.colRemarks, styles.headerText]}>Remarks</Text>
            </View>

            {filtered.length === 0 ? (
              <View style={styles.center}>
                <Text style={{ color: Theme.colors.textMuted }}>No matching properties found.</Text>
              </View>
            ) : (
              filtered.map((item, idx) => {
                const key = String(item.id);
                const imgUrl = item.image1
                  ? getUploadUrl(String(item.image1).replace(/\\/g, '/'))
                  : '';
                const title = toSafeText(item.title, 'Untitled Property');

                return (
                  <View key={key} style={styles.row}>
                    <Text style={[styles.cell, styles.colSno]}>{idx + 1}</Text>
                    <Text style={[styles.cell, styles.colDate]}>
                      {toSafeText(item.created_at, '-')}
                    </Text>

                    <View style={[styles.cell, styles.colNameMobile]}>
                      <Text style={styles.primaryText}>{formatUploadedBy(item)}</Text>
                      <Text style={styles.subText}>{formatMobile(item)}</Text>
                    </View>

                    <View style={[styles.cell, styles.colDetails, styles.detailsRow]}>
                      {imgUrl ? (
                        <TouchableOpacity
                          onPress={() => {
                            setPreviewTitle(title);
                            setPreviewUrl(imgUrl);
                          }}
                        >
                          <Image source={{ uri: imgUrl }} style={styles.thumb} resizeMode="cover" />
                        </TouchableOpacity>
                      ) : (
                        <View style={[styles.thumb, styles.noImg]}>
                          <Ionicons name="home-outline" size={20} color="#94A3B8" />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.primaryText} numberOfLines={1}>
                          {title}
                        </Text>
                        <Text style={styles.subText}>
                          {item.category || '-'} • {item.location || '-'}
                          {item.area ? ` (${item.area})` : ''} • ₹{item.price ?? 'N/A'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.cell, styles.colPurpose, styles.purposeBox]}>
                      <TouchableOpacity
                        style={styles.verifyBtn}
                        onPress={() => setVerifyItem(item)}
                      >
                        <Text style={styles.btnText}>Verify Mobile</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.visitBtn}
                        onPress={() => openScheduleVisit(item)}
                      >
                        <Text style={styles.btnText}>Schedule Visit</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.cell, styles.colRemarks, styles.remarksBox]}>
                      <TextInput
                        style={styles.remarkInput}
                        placeholder="Enter remark..."
                        value={remarksMap[key] ?? ''}
                        onChangeText={(val) =>
                          setRemarksMap((prev) => ({ ...prev, [key]: val }))
                        }
                      />
                      <TouchableOpacity
                        style={styles.saveBtn}
                        disabled={savingRemarkId === key}
                        onPress={() => handleSaveRemark(item)}
                      >
                        <Text style={styles.btnText}>
                          {savingRemarkId === key ? '...' : 'Save'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      )}

      {/* Large Image Preview Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={!!previewUrl}
        onRequestClose={() => setPreviewUrl(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.imageModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{previewTitle}</Text>
              <TouchableOpacity onPress={() => setPreviewUrl(null)}>
                <Ionicons name="close" size={24} color="#0F172A" />
              </TouchableOpacity>
            </View>
            {previewUrl ? (
              <Image source={{ uri: previewUrl }} style={styles.largeImg} resizeMode="contain" />
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Verify Mobile Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={!!verifyItem}
        onRequestClose={() => setVerifyItem(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Uploaded By Contact</Text>
            <Text style={styles.subText}>Property: {toSafeText(verifyItem?.title, '-')}</Text>
            <Text style={styles.subText}>
              Uploaded By: {verifyItem ? formatUploadedBy(verifyItem) : 'Owner'}
            </Text>
            <Text style={styles.phoneText}>{verifyItem ? formatMobile(verifyItem) : ''}</Text>
            <TouchableOpacity style={styles.darkBtn} onPress={() => setVerifyItem(null)}>
              <Text style={styles.btnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Schedule Visit Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={!!visitItem}
        onRequestClose={() => {
          setVisitItem(null);
          setShowCalendarPicker(false);
        }}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Schedule Visit</Text>
            <Text style={styles.subText}>{toSafeText(visitItem?.title, '')}</Text>

            <View style={styles.pickerRow}>
              <TextInput
                style={[styles.modalInput, { flex: 1, marginBottom: 0 }]}
                placeholder="Visit Date (YYYY-MM-DD)"
                value={visitDate}
                onChangeText={setVisitDate}
              />
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setShowCalendarPicker((prev) => !prev)}
              >
                <Ionicons name="calendar-outline" size={20} color="#FFF" />
              </TouchableOpacity>
              {Platform.OS === 'web' ? (
                <View style={styles.webNativeWrap}>
                  {React.createElement('input', {
                    type: 'date',
                    value: visitDate,
                    onChange: (e: any) => setVisitDate(e.target.value || ''),
                    style: { border: 'none', background: 'transparent', fontSize: 12 },
                  })}
                </View>
              ) : null}
            </View>

            {showCalendarPicker ? (
              <View style={styles.miniCalendar}>
                <View style={styles.calHeader}>
                  <TouchableOpacity
                    onPress={() =>
                      setCalendarMonth(
                        new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                      )
                    }
                  >
                    <Ionicons name="chevron-back" size={18} color="#0F172A" />
                  </TouchableOpacity>
                  <Text style={styles.calTitle}>
                    {calendarMonth.toLocaleString('en-US', { month: 'short', year: 'numeric' })}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setCalendarMonth(
                        new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                      )
                    }
                  >
                    <Ionicons name="chevron-forward" size={18} color="#0F172A" />
                  </TouchableOpacity>
                </View>
                <View style={styles.calGrid}>
                  {Array.from(
                    {
                      length: new Date(
                        calendarMonth.getFullYear(),
                        calendarMonth.getMonth() + 1,
                        0
                      ).getDate(),
                    },
                    (_, i) => i + 1
                  ).map((day) => {
                    const ymd = toYmd(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day)
                    );
                    const selected = visitDate === ymd;
                    return (
                      <TouchableOpacity
                        key={ymd}
                        style={[styles.calDay, selected && styles.calDayActive]}
                        onPress={() => {
                          setVisitDate(ymd);
                          setShowCalendarPicker(false);
                        }}
                      >
                        <Text style={[styles.calDayText, selected && styles.calDayTextActive]}>
                          {day}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.pickerRow}>
              <TextInput
                style={[styles.modalInput, { flex: 1, marginBottom: 0 }]}
                placeholder="Visit Time (e.g. 10:30 AM)"
                value={visitTime}
                onChangeText={setVisitTime}
              />
              {Platform.OS === 'web' ? (
                <View style={styles.webNativeWrap}>
                  {React.createElement('input', {
                    type: 'time',
                    onChange: (e: any) => {
                      const val = e.target.value;
                      if (!val) return;
                      const [hh, mm] = val.split(':').map(Number);
                      const suffix = hh >= 12 ? 'PM' : 'AM';
                      const h12 = hh % 12 || 12;
                      setVisitTime(
                        `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${suffix}`
                      );
                    },
                    style: { border: 'none', background: 'transparent', fontSize: 12 },
                  })}
                </View>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.slotRow}
            >
              {TIME_SLOTS.map((slot) => (
                <TouchableOpacity
                  key={slot}
                  style={[styles.slotChip, visitTime === slot && styles.slotChipActive]}
                  onPress={() => setVisitTime(slot)}
                >
                  <Text style={[styles.slotText, visitTime === slot && styles.slotTextActive]}>
                    {slot}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              style={[styles.modalInput, { height: 76 }]}
              placeholder="Details..."
              multiline
              value={visitDetails}
              onChangeText={setVisitDetails}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setVisitItem(null);
                  setShowCalendarPicker(false);
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.darkBtn}
                disabled={submittingVisit}
                onPress={handleSubmitVisit}
              >
                <Text style={styles.btnText}>
                  {submittingVisit ? 'Submitting...' : 'Submit'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  chipActive: { backgroundColor: Theme.colors.primary },
  chipText: { color: '#0F172A', fontWeight: '600', fontSize: 12 },
  chipTextActive: { color: '#FFF' },
  feedbackText: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  tableWrap: { paddingHorizontal: 16, paddingBottom: 24 },
  table: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    overflow: 'hidden',
    minWidth: 1040,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    alignItems: 'center',
  },
  headerRow: { backgroundColor: Theme.colors.primary },
  headerText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  cell: { padding: 10, justifyContent: 'center' },
  colSno: { width: 65 },
  colDate: { width: 155 },
  colNameMobile: { width: 165 },
  colDetails: { width: 290 },
  colPurpose: { width: 150 },
  colRemarks: { width: 235 },
  detailsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 56, height: 56, borderRadius: 8 },
  noImg: { backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 13, fontWeight: '700', color: Theme.colors.text },
  subText: { fontSize: 12, color: Theme.colors.textMuted, marginTop: 2 },
  purposeBox: { gap: 6 },
  verifyBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  visitBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  remarksBox: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  remarkInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    backgroundColor: '#F8FAFC',
  },
  saveBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
  },
  btnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  center: { alignItems: 'center', marginTop: 40, gap: 10 },
  errorText: { color: '#DC2626', fontWeight: '600' },
  retryBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 8,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imageModalCard: {
    width: '92%',
    maxWidth: 720,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  largeImg: { width: '100%', height: 440, borderRadius: 8, backgroundColor: '#0F172A' },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Theme.colors.text },
  phoneText: { fontSize: 20, fontWeight: '800', color: '#2563EB', paddingVertical: 6 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 8,
  },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  iconBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 8,
  },
  webNativeWrap: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
    backgroundColor: '#F8FAFC',
  },
  miniCalendar: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  calTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  calDay: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  calDayActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  calDayText: { fontSize: 12, color: '#0F172A', fontWeight: '600' },
  calDayTextActive: { color: '#FFF' },
  slotRow: { gap: 6, paddingBottom: 8 },
  slotChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  slotChipActive: { backgroundColor: '#0D9488' },
  slotText: { fontSize: 11, fontWeight: '600', color: '#0F172A' },
  slotTextActive: { color: '#FFF' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  cancelBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  cancelText: { color: '#0F172A', fontWeight: '700', fontSize: 13 },
  darkBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
});
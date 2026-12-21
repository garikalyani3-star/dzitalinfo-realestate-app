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
  shortDesc?: string | null;
  fullDesc?: string | null;
  amenities?: string | null;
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
  const currentUser = getLoggedInUser();
  const isAdmin = currentUser.role.toLowerCase() === 'admin';

  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [latestVisitMap, setLatestVisitMap] = useState<Record<string, string>>({});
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

  // Admin Edit modal & Delete state
  const [editItem, setEditItem] = useState<PropertyItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

      const [propRes, visitRes] = await Promise.all([
        apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`, { method: 'GET' }),
        apiRequest<any>(ENDPOINTS?.VISITS || '/visits.php', { method: 'GET' }).catch(() => null),
      ]);

      const list: PropertyItem[] = Array.isArray(propRes?.data)
        ? propRes.data
        : Array.isArray(propRes)
        ? propRes
        : [];

      const visitList: any[] = Array.isArray(visitRes?.data)
        ? visitRes.data
        : Array.isArray(visitRes?.visits)
        ? visitRes.visits
        : Array.isArray(visitRes)
        ? visitRes
        : [];

      const visitSummaryMap: Record<string, string> = {};
      visitList.forEach((v) => {
        const pid = String(v?.property_id ?? '');
        if (!pid || visitSummaryMap[pid]) return;
        const dt = [toSafeText(v?.visit_date), toSafeText(v?.visit_time)]
          .filter(Boolean)
          .join(' ');
        const det = toSafeText(v?.details);
        visitSummaryMap[pid] = dt ? `Visit: ${dt}${det ? ` - ${det}` : ''}` : det;
      });

      setLatestVisitMap(visitSummaryMap);
      setProperties(list);

      setRemarksMap((prev) => {
        const next: Record<string, string> = {};
        list.forEach((p) => {
          const key = String(p.id);
          const serverRemark = toSafeText(p.remarks);
          next[key] = serverRemark || visitSummaryMap[key] || prev[key] || '';
        });
        return next;
      });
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
    const toDateOnly = (v?: string | null) => toSafeText(v).slice(0, 10);

    return properties.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' ||
        String(item.category || '').toLowerCase() === selectedCategory.toLowerCase();
      if (!matchesCat) return false;

      const itemDate = toDateOnly(item.created_at);
      if (appliedFromDate && (!itemDate || itemDate < appliedFromDate)) return false;
      if (appliedToDate && (!itemDate || itemDate > appliedToDate)) return false;

      if (!q) return true;

      const key = String(item.id);
      const effectiveRemark = remarksMap[key] ?? latestVisitMap[key] ?? '';
      const haystack = [
        item.title,
        item.category,
        item.location,
        item.area,
        item.nearby_location,
        item.uploaded_by,
        item.user_role,
        effectiveRemark,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [
    properties,
    searchText,
    selectedCategory,
    remarksMap,
    latestVisitMap,
    appliedFromDate,
    appliedToDate,
  ]);
 const applyVisitMobileRemark = async (item: PropertyItem, saveToBackend = false) => {
    const key = String(item.id);
    const mobile = formatMobile(item);
    const tag = `by visit mobile: ${mobile}`;

    const current = toSafeText(remarksMap[key] ?? latestVisitMap[key] ?? item.remarks);
    const nextRemark = current
      ? current.toLowerCase().includes(tag.toLowerCase())
        ? current
        : `${current} | ${tag}`
      : tag;

    setRemarksMap((prev) => ({ ...prev, [key]: nextRemark }));
    setProperties((prev) =>
      prev.map((p) => (String(p.id) === key ? { ...p, remarks: nextRemark } : p))
    );

    if (saveToBackend) {
      try {
        setSavingRemarkId(key);
        await apiRequest('/properties.php', {
          method: 'POST',
          body: {
            action: 'update_remark',
            property_id: item.id,
            remarks: nextRemark,
          },
        });
        setFeedback(`Saved "${tag}" for ${toSafeText(item.title, `#${key}`)}.`);
      } catch {
        setFeedback(`Updated remark locally for ${toSafeText(item.title, `#${key}`)}.`);
      } finally {
        setSavingRemarkId(null);
      }
    }
  };
  const handleSaveRemark = async (item: PropertyItem) => {
    const key = String(item.id);
    const value = toSafeText(remarksMap[key] ?? latestVisitMap[key] ?? item.remarks);
    try {
      setSavingRemarkId(key);
      setFeedback(null);
      const res: any = await apiRequest('/properties.php', {
        method: 'POST',
        body: {
          action: 'update_remark',
          property_id: item.id,
          remarks: value,
        },
      });
      if (res?.status === false || res?.success === false) {
        setFeedback(res?.message || res?.error || 'DB remark update failed.');
        return;
      }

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
      const detailsPart = visitDetails.trim();
      const summary = `Visit: ${visitDate.trim()} ${visitTime.trim()} - by schedule visit${
        detailsPart ? `: ${detailsPart}` : ''
      }`;
      setLatestVisitMap((prev) => ({ ...prev, [key]: summary }));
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

  const openEditModal = (item: PropertyItem) => {
    const key = String(item.id);
    setEditItem(item);
    setEditTitle(toSafeText(item.title));
    setEditCategory(toSafeText(item.category));
    setEditLocation(toSafeText(item.location));
    setEditArea(toSafeText(item.area));
    setEditPrice(item.price !== null && item.price !== undefined ? String(item.price) : '');
    setEditRemarks(toSafeText(remarksMap[key] ?? latestVisitMap[key] ?? item.remarks));
    setFeedback(null);
  };

  const handleUpdateProperty = async () => {
    if (!editItem) return;
    const key = String(editItem.id);
    try {
      setSavingEdit(true);
      setFeedback(null);

      const form = new URLSearchParams();
      form.append('id', key);
      form.append('title', editTitle.trim());
      form.append('category', editCategory.trim());
      form.append('location', editLocation.trim());
      form.append('area', editArea.trim());
      form.append('price', editPrice.trim() || '0');
      form.append('shortDesc', toSafeText(editItem.shortDesc));
      form.append('fullDesc', toSafeText(editItem.fullDesc));
      form.append('amenities', toSafeText(editItem.amenities));
      form.append('image1', toSafeText(editItem.image1));

      await apiRequest('/properties.php', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });

      await apiRequest('/properties.php', {
        method: 'POST',
        body: {
          action: 'update_remark',
          property_id: editItem.id,
          remarks: editRemarks.trim(),
        },
      }).catch(() => null);

      setProperties((prev) =>
        prev.map((p) =>
          String(p.id) === key
            ? {
                ...p,
                title: editTitle.trim(),
                category: editCategory.trim(),
                location: editLocation.trim(),
                area: editArea.trim(),
                price: editPrice.trim() || '0',
                remarks: editRemarks.trim(),
              }
            : p
        )
      );
      setRemarksMap((prev) => ({ ...prev, [key]: editRemarks.trim() }));
      setFeedback(`Updated ${editTitle.trim() || `#${key}`}.`);
      setEditItem(null);
    } catch (e: any) {
      setFeedback(e?.message || 'Failed to update property.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteProperty = async (item: PropertyItem) => {
    const key = String(item.id);
    const confirmed =
      typeof window !== 'undefined' && typeof window.confirm === 'function'
        ? window.confirm(`Delete "${toSafeText(item.title, `#${key}`)}"?`)
        : true;
    if (!confirmed) return;

    try {
      setDeletingId(key);
      setFeedback(null);
      await apiRequest('/properties.php', {
        method: 'DELETE',
        body: { id: item.id },
      });
      setProperties((prev) => prev.filter((p) => String(p.id) !== key));
      setFeedback(`Deleted ${toSafeText(item.title, `#${key}`)}.`);
    } catch (e: any) {
      setFeedback(e?.message || 'Failed to delete property.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Search Property" subtitle={`${filtered.length} properties found`} />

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

      <View style={styles.dateFilterWrap}>
        <View style={styles.dateField}>
          <Text style={styles.dateLabel}>From</Text>
          {Platform.OS === 'web' ? (
            React.createElement('input', {
              type: 'date',
              value: fromDate,
              onChange: (e: any) => setFromDate(e.target.value || ''),
              style: { border: 'none', background: 'transparent', fontSize: 12, color: '#0F172A' },
            })
          ) : (
            <TextInput style={styles.dateInput} placeholder="YYYY-MM-DD" value={fromDate} onChangeText={setFromDate} />
          )}
        </View>

        <View style={styles.dateField}>
          <Text style={styles.dateLabel}>To</Text>
          {Platform.OS === 'web' ? (
            React.createElement('input', {
              type: 'date',
              value: toDate,
              onChange: (e: any) => setToDate(e.target.value || ''),
              style: { border: 'none', background: 'transparent', fontSize: 12, color: '#0F172A' },
            })
          ) : (
            <TextInput style={styles.dateInput} placeholder="YYYY-MM-DD" value={toDate} onChangeText={setToDate} />
          )}
        </View>

       <View style={styles.compactSearchBox}>
          <Ionicons name="search" size={15} color="#64748B" />
          <TextInput
            style={styles.compactSearchInput}
            placeholder="Search..."
            placeholderTextColor="#64748B"
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        <TouchableOpacity
          style={styles.applyDateBtn}
          onPress={() => {
            if (fromDate && toDate && fromDate > toDate) {
              setFeedback('From date cannot be greater than To date.');
              return;
            }
            setFeedback(null);
            setAppliedFromDate(fromDate.trim());
            setAppliedToDate(toDate.trim());
          }}
        >
          <Text style={styles.btnText}>Search</Text>
        </TouchableOpacity>

        {(fromDate || toDate || appliedFromDate || appliedToDate || searchText) ? (
          <TouchableOpacity
            style={styles.clearDateBtn}
            onPress={() => {
              setFromDate('');
              setToDate('');
              setAppliedFromDate('');
              setAppliedToDate('');
              setSearchText('');
              setFeedback(null);
            }}
          >
            <Text style={styles.cancelText}>Clear</Text>
          </TouchableOpacity>
        ) : null}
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
          style={{ flex: 1 }}
          contentContainerStyle={styles.listWrap}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadProperties(true)} />
          }
        >
          {filtered.length === 0 ? (
            <View style={styles.center}>
              <Text style={{ color: Theme.colors.textMuted }}>No matching properties found.</Text>
            </View>
          ) : (
            filtered.map((item) => {
              const key = String(item.id);
              const imgUrl = item.image1
                ? getUploadUrl(String(item.image1).replace(/\\/g, '/'))
                : '';
              const title = toSafeText(item.title, 'Untitled Property');

              return (
                <View key={key} style={styles.card}>
                  {imgUrl ? (
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => {
                        setPreviewTitle(title);
                        setPreviewUrl(imgUrl);
                      }}
                    >
                      <Image source={{ uri: imgUrl }} style={styles.cardImage} resizeMode="cover" />
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.cardImage, styles.noImg]}>
                      <Ionicons name="home-outline" size={36} color="#94A3B8" />
                    </View>
                  )}
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.category || 'Property'}</Text>
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.titleRow}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
                      <Text style={styles.cardPrice}>₹{item.price ?? 'N/A'}</Text>
                    </View>

                    <View style={styles.metaRow}>
                      <Ionicons name="location-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {item.location || '-'}{item.area ? ` (${item.area})` : ''}
                      </Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.metaRow}>
                      <Ionicons name="person-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>
                        {formatUploadedBy(item)} • {formatMobile(item)}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>{toSafeText(item.created_at, '-')}</Text>
                    </View>

                    <View style={styles.cardActions}>
                      <TouchableOpacity
  style={[styles.verifyBtn, styles.flexBtn]}
  onPress={() => {
    setVerifyItem(item);
    applyVisitMobileRemark(item, false);
  }}
>
  <Text style={styles.btnText}>Verify Mobile</Text>
</TouchableOpacity>
                      <TouchableOpacity style={[styles.visitBtn, styles.flexBtn]} onPress={() => openScheduleVisit(item)}>
                        <Text style={styles.btnText}>Schedule Visit</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.remarksRow}>
                      <TextInput
                        style={styles.remarkInput}
                        placeholder="Enter remark..."
                        value={remarksMap[key] ?? latestVisitMap[key] ?? ''}
                        onChangeText={(val) => setRemarksMap((prev) => ({ ...prev, [key]: val }))}
                      />
                      <TouchableOpacity
                        style={styles.saveBtn}
                        disabled={savingRemarkId === key}
                        onPress={() => handleSaveRemark(item)}
                      >
                        <Text style={styles.btnText}>{savingRemarkId === key ? '...' : 'Save'}</Text>
                      </TouchableOpacity>
                    </View>

                  </View>
                </View>
              );
            })
          )}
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
           <TouchableOpacity
              style={styles.darkBtn}
              onPress={() => {
                const current = verifyItem;
                setVerifyItem(null);
                if (current) {
                  void applyVisitMobileRemark(current, true);
                }
              }}
            >
              <Text style={styles.btnText}>Close & Save Remark</Text>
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

      {/* Admin Edit Property Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={!!editItem}
        onRequestClose={() => setEditItem(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Property</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Title"
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Category"
              value={editCategory}
              onChangeText={setEditCategory}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Location"
              value={editLocation}
              onChangeText={setEditLocation}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Area"
              value={editArea}
              onChangeText={setEditArea}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Price"
              keyboardType="numeric"
              value={editPrice}
              onChangeText={setEditPrice}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Remarks"
              value={editRemarks}
              onChangeText={setEditRemarks}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditItem(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.darkBtn}
                disabled={savingEdit}
                onPress={handleUpdateProperty}
              >
                <Text style={styles.btnText}>{savingEdit ? 'Saving...' : 'Update'}</Text>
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
    dateFilterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    gap: 6,
  },
  dateLabel: { fontSize: 12, fontWeight: '700', color: '#334155' },
  dateInput: { width: 105, paddingVertical: 7, fontSize: 12, color: Theme.colors.text },
  applyDateBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  clearDateBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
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
  tableAdmin: { minWidth: 1200 },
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
  colActions: { width: 150 },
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
      listWrap: { padding: 16, paddingBottom: 32, gap: 16 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardImage: { width: '100%', height: 180 },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 14, gap: 8 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: Theme.colors.text },
  cardPrice: { fontSize: 16, fontWeight: '800', color: '#2563EB' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { flex: 1, fontSize: 12, color: Theme.colors.textMuted },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 2 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  flexBtn: { flex: 1, alignItems: 'center', paddingVertical: 9 },
  remarksRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 },
  compactSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    gap: 6,
    minWidth: 140,
  },
  compactSearchInput: { flex: 1, paddingVertical: 7, fontSize: 12, color: Theme.colors.text },
  editBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
  },
  deleteBtn: {
    backgroundColor: '#DC2626',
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
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  Platform,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';
import { apiRequest, getUploadUrl } from '../../config/api';
import { ENDPOINTS } from '../../config/config';

const LOGGED_IN_USER_KEY = 'loggedInUser';

export interface UploadedPropertyRecord {
  id?: number | string | null;
  category?: string | number | null;
  title?: string | number | null;
  location?: string | number | null;
  nearby_location?: string | number | null;
  address?: string | number | null;
  price?: string | number | null;
  area?: string | number | null;
  shortDesc?: string | number | null;
  fullDesc?: string | number | null;
  amenities?: string | number | null;
  image1?: string | null;
  created_at?: string | number | null;
  units_of_measure?: string | number | null;
  total_units?: string | number | null;
  per_unit_value?: string | number | null;
  uploaded_by?: string | null;
  created_by?: string | null;
  user_name?: string | null;
  user_role?: string | null;
}

interface ActiveUploader {
  username: string;
  role: string;
}

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Plot', 'Commercial', 'Independent House'];

const toSafeText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
};

const getActiveUploader = (): ActiveUploader => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(LOGGED_IN_USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const uname = toSafeText(parsed?.username);
        if (uname) {
          return {
            username: uname,
            role: toSafeText(parsed?.role, 'user'),
          };
        }
      }
    }
  } catch {
    // Ignore storage read error
  }

  try {
    const gUser = (globalThis as any).__LOGGED_IN_USER__;
    const uname = toSafeText(gUser?.username);
    if (uname) {
      return {
        username: uname,
        role: toSafeText(gUser?.role, 'user'),
      };
    }
  } catch {
    // Ignore global read error
  }

  return { username: 'unknown', role: 'user' };
};
// "2026-12-22 05:40:25" -> "22-12-2026 05:40 AM"
const formatDateTime = (value?: unknown): string => {
  const text = toSafeText(value);
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) return text || '-';
  const [, y, mo, d, hh, mm] = m;
  const h = Number(hh);
  const h12 = String(h % 12 || 12).padStart(2, '0');
  return `${d}-${mo}-${y} ${h12}:${mm} ${h >= 12 ? 'PM' : 'AM'}`;
};
export default function AddPropertyScreen() {
  const [propertyType, setPropertyType] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [nearbyLocation, setNearbyLocation] = useState('');
  const [address, setAddress] = useState('');
  const [squareFeet, setSquareFeet] = useState('');
  const [squareYards, setSquareYards] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
    const [showForm, setShowForm] = useState(false);

  const [uploadedData, setUploadedData] = useState<UploadedPropertyRecord[]>([]);
  const [searchText, setSearchText] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const extractList = (res: any): UploadedPropertyRecord[] => {
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.properties)) return res.properties;
    if (Array.isArray(res)) return res;
    return [];
  };

  const fetchUploadedPropertyData = async () => {
    try {
      setLoadingData(true);
      setDataError(null);

      let list: UploadedPropertyRecord[] = [];
      let lastMessage = '';

      if (ENDPOINTS.UPLOAD_PROPERTY) {
        try {
          const uploadRes = await apiRequest<any>(ENDPOINTS.UPLOAD_PROPERTY, {
            method: 'GET',
          });
          const parsedUpload = extractList(uploadRes);
          if (parsedUpload.length > 0) {
            list = parsedUpload;
          } else if (uploadRes?.message) {
            lastMessage = toSafeText(uploadRes.message);
          }
        } catch {
          // Fallback to properties endpoint if upload endpoint GET requires auth
        }
      }

      if (list.length === 0 && ENDPOINTS.PROPERTIES) {
                const propRes = await apiRequest<any>(`${ENDPOINTS.PROPERTIES}?all=1`, {
          method: 'GET',
        });
        const parsedProps = extractList(propRes);
        if (parsedProps.length > 0 || propRes?.status === true) {
          list = parsedProps;
          lastMessage = '';
        } else if (propRes?.message) {
          lastMessage = toSafeText(propRes.message);
        }
      }
             const uploader = getActiveUploader();
const me = uploader.username.trim().toLowerCase();
const isAdmin = uploader.role.trim().toLowerCase() === 'admin';

if (!isAdmin) {
  list = list.filter(
    (p) =>
      String(p.uploaded_by || p.created_by || p.user_name || '')
        .trim()
        .toLowerCase() === me
  );
}
      if (list.length > 0) {
        setUploadedData(list);
      } else if (lastMessage) {
        setUploadedData([]);
        setDataError(lastMessage);
      } else {
        setUploadedData([]);
      }
    } catch (err: any) {
      setDataError(toSafeText(err?.message, 'Unable to load property data.'));
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchUploadedPropertyData();
  }, []);

  const filteredData = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return uploadedData.filter((item) => {
      const createdYmd = toSafeText(item?.created_at).slice(0, 10);
      if (appliedFromDate && (!createdYmd || createdYmd < appliedFromDate)) return false;
      if (appliedToDate && (!createdYmd || createdYmd > appliedToDate)) return false;
      if (!q) return true;

      const haystack = [
        item?.id,
        item?.title,
        item?.category,
        item?.price,
        item?.location,
        item?.area,
        item?.uploaded_by,
        item?.created_by,
        item?.user_name,
        item?.created_at,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [uploadedData, appliedSearch, appliedFromDate, appliedToDate]);

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Please allow photo access to upload property image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        if (Platform.OS === 'web' && (asset as any).file) {
          setImageFile((asset as any).file);
        }
      }
    } catch {
      Alert.alert('Error', 'Unable to open image picker.');
    }
  };

  const resetForm = () => {
    setPropertyType('');
    setPrice('');
    setLocation('');
    setNearbyLocation('');
    setAddress('');
    setSquareFeet('');
    setSquareYards('');
    setDescription('');
    setImageUri(null);
    setImageFile(null);
  };

  const handleSubmitProperty = async () => {
    try {
      setSubmitting(true);
      const formData = new FormData();
      const uploader = getActiveUploader();

      const areaSummary =
        toSafeText(squareFeet) ||
        (toSafeText(squareYards) ? `${toSafeText(squareYards)} sq.yd` : '');
      const computedTitle =
        [toSafeText(propertyType), toSafeText(location)].filter(Boolean).join(' - ') ||
        toSafeText(propertyType) ||
        'Property';

      formData.append('title', computedTitle);
      formData.append('category', toSafeText(propertyType));
      formData.append('property_type', toSafeText(propertyType));
      formData.append('price', toSafeText(price));
      formData.append('location', toSafeText(location));
      formData.append('nearby_location', toSafeText(nearbyLocation));
      formData.append('address', toSafeText(address));
      formData.append('area', areaSummary);
      formData.append('square_feet', toSafeText(squareFeet));
      formData.append('square_yards', toSafeText(squareYards));
      formData.append('shortDesc', toSafeText(description));
      formData.append('fullDesc', toSafeText(description));

      // Uploader details (who uploaded the data)
      formData.append('uploaded_by', uploader.username);
      formData.append('created_by', uploader.username);
      formData.append('user_name', uploader.username);
      formData.append('user_role', uploader.role);

      if (Platform.OS === 'web' && imageFile) {
        formData.append('image1', imageFile, toSafeText(imageFile.name, 'property.jpg'));
      } else if (imageUri) {
        const filename = toSafeText(imageUri.split('/').pop(), 'property.jpg');
        formData.append('image1', {
          uri: imageUri,
          name: filename,
          type: 'image/jpeg',
        } as any);
      }

      const targetEndpoint = ENDPOINTS.UPLOAD_PROPERTY || ENDPOINTS.PROPERTIES;
      const data = await apiRequest<any>(targetEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (data?.status === true || data?.success) {
        Alert.alert('Success', toSafeText(data?.message, 'Property uploaded successfully!'));
        resetForm();
        setShowForm(false);
        await fetchUploadedPropertyData();
      } else {
        Alert.alert('Error', toSafeText(data?.message, 'Failed to upload property.'));
      }
    } catch (error: any) {
      Alert.alert(
        'Network Error',
        toSafeText(error?.message, 'Could not reach upload_property.php.')
      );
    } finally {
      setSubmitting(false);
    }
  };

   return (
    <SafeAreaView style={styles.container}>
      <Header title="My Properties" subtitle="Add & manage your properties" />

      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.addPropertyBtn} onPress={() => setShowForm(true)}>
          <Text style={styles.addPropertyBtnText}>+ Add Property</Text>
        </TouchableOpacity>

        <View style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>My Properties ({filteredData.length})</Text>
            <TouchableOpacity style={styles.smallBtn} onPress={fetchUploadedPropertyData}>
              <Text style={styles.smallBtnText}>Refresh</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterRow}>
            <View style={styles.dateBox}>
              <Text style={styles.dateLabel}>From</Text>
              {Platform.OS === 'web' ? (
                React.createElement('input', {
                  type: 'date',
                  value: fromDate,
                  onChange: (e: any) => setFromDate(e.target.value || ''),
                  style: { border: 'none', background: 'transparent', fontSize: 12, color: '#0F172A' },
                })
              ) : (
                <TextInput
                  style={styles.dateInput}
                  placeholder="YYYY-MM-DD"
                  value={fromDate}
                  onChangeText={setFromDate}
                />
              )}
            </View>

            <View style={styles.dateBox}>
              <Text style={styles.dateLabel}>To</Text>
              {Platform.OS === 'web' ? (
                React.createElement('input', {
                  type: 'date',
                  value: toDate,
                  onChange: (e: any) => setToDate(e.target.value || ''),
                  style: { border: 'none', background: 'transparent', fontSize: 12, color: '#0F172A' },
                })
              ) : (
                <TextInput
                  style={styles.dateInput}
                  placeholder="YYYY-MM-DD"
                  value={toDate}
                  onChangeText={setToDate}
                />
              )}
            </View>

            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              value={searchText}
              onChangeText={setSearchText}
                            returnKeyType="search"
              onSubmitEditing={() => setAppliedSearch(searchText.trim())}
            />

            <TouchableOpacity
              style={styles.smallBtn}
              onPress={() => {
                if (fromDate && toDate && fromDate > toDate) {
                  Alert.alert('Invalid Date', 'From date cannot be greater than To date.');
                  return;
                }
                setAppliedFromDate(fromDate.trim());
                setAppliedToDate(toDate.trim());
                setAppliedSearch(searchText.trim());
              }}
            >
              <Text style={styles.smallBtnText}>Search</Text>
            </TouchableOpacity>

            {fromDate || toDate || searchText || appliedFromDate || appliedToDate || appliedSearch ? (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => {
                  setFromDate('');
                  setToDate('');
                  setSearchText('');
                  setAppliedFromDate('');
                  setAppliedToDate('');
                  setAppliedSearch('');
                }}
              >
                <Text style={styles.clearBtnText}>Clear</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {loadingData ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="small" color={Theme.colors.primary} />
            </View>
          ) : dataError ? (
            <View style={styles.centerState}>
              <Text style={styles.errorText}>{dataError}</Text>
              <TouchableOpacity style={styles.smallBtn} onPress={fetchUploadedPropertyData}>
                <Text style={styles.smallBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : filteredData.length === 0 ? (
            <View style={styles.centerState}>
              <Text style={styles.emptyText}>No matching properties found.</Text>
            </View>
          ) : (
                        <View style={styles.cardList}>
              {filteredData.map((item, idx) => {
                const rawImage =
                  typeof item?.image1 === 'string' ? item.image1.split('\\').join('/') : '';
                const imageUrl = rawImage ? getUploadUrl(rawImage) : '';
                const displayTitle = toSafeText(item?.title, 'Property');
                const displayCategory = toSafeText(item?.category, 'General');
                const displayArea = toSafeText(item?.area);
                const displayLocText = toSafeText(item?.location);
                const displayLoc = [displayLocText, displayArea].filter(Boolean).join(', ') || '-';
                const priceText = toSafeText(item?.price);
                const displayPrice = priceText ? `₹${priceText}` : 'N/A';
                const createdText = formatDateTime(item?.created_at);
                const uploaderName =
                  toSafeText(item?.uploaded_by) ||
                  toSafeText(item?.created_by) ||
                  toSafeText(item?.user_name) ||
                  '-';
                const roleSuffix =
                  getActiveUploader().role.toLowerCase() === 'admin' && item?.user_role
                    ? ` (${toSafeText(item.user_role)})`
                    : '';
                const itemId = toSafeText(item?.id, String(idx));

                return (
                  <View key={`${itemId}-${idx}`} style={styles.propCard}>
                    <View>
                      {imageUrl ? (
                        <Image source={{ uri: imageUrl }} style={styles.propCardImage} resizeMode="cover" />
                      ) : (
                        <View style={[styles.propCardImage, styles.noThumb]}>
                          <Text style={styles.noThumbText}>No Image</Text>
                        </View>
                      )}
                      <View style={styles.propBadge}>
                        <Text style={styles.propBadgeText}>{displayCategory}</Text>
                      </View>
                    </View>

                    <View style={styles.propBody}>
                      <View style={styles.propTitleRow}>
                        <Text style={styles.propTitle} numberOfLines={1}>{displayTitle}</Text>
                        <Text style={styles.propPrice}>{displayPrice}</Text>
                      </View>
                      <Text style={styles.propMeta} numberOfLines={1}>📍 {displayLoc}</Text>
                      <View style={styles.propDivider} />
                      <Text style={styles.propMeta}>👤 {`${uploaderName}${roleSuffix}`}</Text>
                      <Text style={styles.propMeta}>🕒 {createdText}</Text>
                      <Text style={styles.propId}>ID: {itemId}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showForm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForm(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Add Property</Text>
              <TouchableOpacity onPress={() => setShowForm(false)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionHeading}>Property Images</Text>
                <TouchableOpacity style={styles.addImageBtn} onPress={handlePickImage}>
                  <Text style={styles.addImageBtnText}>
                    {imageUri ? 'Change Image' : '+ Add Image'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.filePickerBox} onPress={handlePickImage}>
                <View style={styles.chooseFileBadge}>
                  <Text style={styles.chooseFileText}>Choose File</Text>
                </View>
                <Text style={styles.fileNameText} numberOfLines={1}>
                  {imageUri
                    ? toSafeText(imageUri.split('/').pop(), 'Selected image')
                    : 'No file chosen'}
                </Text>
              </TouchableOpacity>

              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
              ) : null}

              <View style={styles.twoColRow}>
                <View style={styles.col}>
                  <Text style={styles.label}>Property Type</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Select Type (e.g. Plot, Villa)"
                    value={propertyType}
                    onChangeText={setPropertyType}
                  />
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.typeChips}
                  >
                    {PROPERTY_TYPES.map((typeOption) => {
                      const selected = propertyType.toLowerCase() === typeOption.toLowerCase();
                      return (
                        <TouchableOpacity
                          key={typeOption}
                          style={[styles.typeChip, selected && styles.typeChipActive]}
                          onPress={() => setPropertyType(typeOption)}
                        >
                          <Text
                            style={[styles.typeChipText, selected && styles.typeChipTextActive]}
                          >
                            {typeOption}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.col}>
                  <Text style={styles.label}>Price (₹)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Price"
                    keyboardType="numeric"
                    value={price}
                    onChangeText={setPrice}
                  />
                </View>
              </View>

              <View style={styles.twoColRow}>
                <View style={styles.col}>
                  <Text style={styles.label}>Location</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Location"
                    value={location}
                    onChangeText={setLocation}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Nearby Location</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Nearby Location"
                    value={nearbyLocation}
                    onChangeText={setNearbyLocation}
                  />
                </View>
              </View>

              <Text style={styles.label}>Address</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter full address"
                multiline
                numberOfLines={3}
                value={address}
                onChangeText={setAddress}
              />

              <View style={styles.twoColRow}>
                <View style={styles.col}>
                  <Text style={styles.label}>Square Feet</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Square Feet"
                    keyboardType="numeric"
                    value={squareFeet}
                    onChangeText={setSquareFeet}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Square Yards</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Square Yards"
                    keyboardType="numeric"
                    value={squareYards}
                    onChangeText={setSquareYards}
                  />
                </View>
              </View>

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.largeTextArea]}
                placeholder="Enter property description"
                multiline
                numberOfLines={4}
                value={description}
                onChangeText={setDescription}
              />

              <TouchableOpacity
                style={styles.uploadSubmitBtn}
                disabled={submitting}
                onPress={handleSubmitProperty}
              >
                <Text style={styles.uploadSubmitBtnText}>
                  {submitting ? 'Uploading...' : 'Upload Property'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
    addPropertyBtn: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  addPropertyBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  closeText: { fontSize: 20, fontWeight: '700', color: '#64748B', paddingHorizontal: 6 },
  container: { flex: 1, backgroundColor: Theme.colors.background },
  content: { padding: 16, gap: 16 },
  card: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, ...Theme.shadow },
  sectionHeading: { fontSize: 16, fontWeight: '800', color: Theme.colors.text, marginBottom: 10 },
  addImageBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addImageBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  filePickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 8,
    backgroundColor: '#FFF',
    marginBottom: 12,
    overflow: 'hidden',
  },
  chooseFileBadge: {
    backgroundColor: '#F1F5F9',
    borderRightWidth: 1,
    borderRightColor: Theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chooseFileText: { fontSize: 13, fontWeight: '600', color: Theme.colors.text },
  fileNameText: { flex: 1, paddingHorizontal: 12, fontSize: 13, color: Theme.colors.textMuted },
  previewImage: { width: '100%', height: 150, borderRadius: 10, marginBottom: 14 },
  twoColRow: { flexDirection: 'row', gap: 12 },
  col: { flex: 1 },
  label: { fontSize: 13, fontWeight: '700', color: Theme.colors.text, marginBottom: 6 },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  typeChips: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  typeChipActive: { backgroundColor: Theme.colors.primary },
  typeChipText: { fontSize: 11, fontWeight: '600', color: Theme.colors.text },
  typeChipTextActive: { color: '#FFF' },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  largeTextArea: { minHeight: 96, textAlignVertical: 'top' },
  uploadSubmitBtn: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  uploadSubmitBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  sectionCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    gap: 12,
    ...Theme.shadow,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Theme.colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  smallBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  centerState: { padding: 20, alignItems: 'center', gap: 8 },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  emptyText: { color: Theme.colors.textMuted, fontSize: 13 },
  itemCard: {
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: Theme.colors.text },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    overflow: 'hidden',
  },
  itemMeta: { fontSize: 12, color: Theme.colors.textMuted },
  recordImage: { width: '100%', height: 110, borderRadius: 8, marginTop: 6 },
  itemTime: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
 filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  dateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FFF',
    gap: 6,
  },
  dateLabel: { fontSize: 12, fontWeight: '700', color: '#334155' },
  dateInput: { width: 105, fontSize: 12, color: Theme.colors.text, paddingVertical: 2 },
  clearBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  clearBtnText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  table: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#FFF',
    minWidth: 820,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tableHeaderRow: {
    backgroundColor: Theme.colors.primary,
  },
  tableHeaderText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tableCell: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  colSno: { width: 65 },
  colId: { width: 70 },
  colDate: { width: 165 },
  colDetails: { width: 520 },
  detailsCell: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tableThumb: { width: 56, height: 42, borderRadius: 6, backgroundColor: '#F1F5F9' },
  noThumb: { alignItems: 'center', justifyContent: 'center' },
  noThumbText: { color: '#94A3B8', fontSize: 12 },
  cellText: { fontSize: 12, color: Theme.colors.text },
  cellBold: { fontSize: 12, fontWeight: '700', color: Theme.colors.text },
  cellMuted: { fontSize: 11, color: '#64748B' },
    cardList: { gap: 14 },
    propCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  propCardImage: { width: '100%', height: 180, backgroundColor: '#F1F5F9' },
  propBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  propBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  propBody: { padding: 14, gap: 6 },
  propTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  propTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: Theme.colors.text },
  propPrice: { fontSize: 16, fontWeight: '800', color: '#2563EB' },
  propMeta: { fontSize: 12, color: '#64748B' },
  propDivider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 2 },
  propId: { fontSize: 11, color: '#94A3B8' },
  searchInput: {
    minWidth: 160,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    backgroundColor: '#FFF',
    color: Theme.colors.text,
  },
});
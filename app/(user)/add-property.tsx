import React, { useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';
import { apiRequest } from '../../config/api';
import { ENDPOINTS } from '../../config/config';

export default function AddPropertyScreen() {
  const [step, setStep] = useState(1);
  const [listingType, setListingType] = useState('');
  const [category, setCategory] = useState('');
  const [cityLocality, setCityLocality] = useState('');
  const [bhk, setBhk] = useState('3 BHK');
  const [area, setArea] = useState('');
  const [furnishing, setFurnishing] = useState('');
  const [price, setPrice] = useState('');
  const [amenities, setAmenities] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Please allow photo access to upload property image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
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
    } catch (err) {
      Alert.alert('Error', 'Unable to open image picker.');
    }
  };

  const handleSubmitProperty = async () => {
    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('listing_type', listingType);
      formData.append('category', category);
      formData.append('location', cityLocality);
      formData.append('bhk', bhk);
      formData.append('area', area);
      formData.append('furnishing', furnishing);
      formData.append('price', price);
      formData.append('amenities', amenities);

      if (Platform.OS === 'web' && imageFile) {
        formData.append('image1', imageFile, imageFile.name || 'property.jpg');
      } else if (imageUri) {
        const filename = imageUri.split('/').pop() || 'property.jpg';
        formData.append('image1', {
          uri: imageUri,
          name: filename,
          type: 'image/jpeg',
        } as any);
      }

      // Me POST PHP file name batti ENDPOINTS.PROPERTIES or ENDPOINTS.UPLOAD_PROPERTY vaadandi
      const data = await apiRequest<any>(ENDPOINTS.PROPERTIES, {
        method: 'POST',
        body: formData,
      });

      if (data?.status === true || data?.success) {
        Alert.alert('Success', 'Property submitted for Executive Verification!');
        setStep(1);
        setListingType('');
        setCategory('');
        setCityLocality('');
        setBhk('3 BHK');
        setArea('');
        setFurnishing('');
        setPrice('');
        setAmenities('');
        setImageUri(null);
        setImageFile(null);
      } else {
        Alert.alert('Error', data?.message || 'Failed to submit property.');
      }
    } catch (error: any) {
      Alert.alert('Network Error', error?.message || 'Could not reach the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Add Property" subtitle={`Step ${step} of 4`} />
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${step * 25}%` }]} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          {step === 1 && (
            <>
              <Text style={styles.stepTitle}>1. Basic Property Details</Text>
              <Text style={styles.label}>Listing Type (Sell / Rent)</Text>
              <TextInput
                style={styles.input}
                placeholder="Sell"
                value={listingType}
                onChangeText={setListingType}
              />
              <Text style={styles.label}>Property Category</Text>
              <TextInput
                style={styles.input}
                placeholder="Apartment / Villa / Plot"
                value={category}
                onChangeText={setCategory}
              />
              <Text style={styles.label}>City & Locality</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Vizianagaram / Vizag"
                value={cityLocality}
                onChangeText={setCityLocality}
              />
            </>
          )}

          {step === 2 && (
            <>
              <Text style={styles.stepTitle}>2. Configuration & Specs</Text>
              <Text style={styles.label}>Select BHK</Text>
              <View style={styles.chipRow}>
                {['1 BHK', '2 BHK', '3 BHK', '4+ BHK'].map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, bhk === item && styles.activeChip]}
                    onPress={() => setBhk(item)}
                  >
                    <Text style={{ color: bhk === item ? '#FFF' : Theme.colors.text, fontWeight: '600' }}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.label}>Built-up Area (sq.ft)</Text>
              <TextInput
                style={styles.input}
                placeholder="1550"
                keyboardType="numeric"
                value={area}
                onChangeText={setArea}
              />
              <Text style={styles.label}>Furnishing Status</Text>
              <TextInput
                style={styles.input}
                placeholder="Semi-Furnished"
                value={furnishing}
                onChangeText={setFurnishing}
              />
            </>
          )}

          {step === 3 && (
            <>
              <Text style={styles.stepTitle}>3. Pricing & Amenities</Text>
              <Text style={styles.label}>Expected Price (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="75,00,000"
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />
              <Text style={styles.label}>Amenities</Text>
              <TextInput
                style={styles.input}
                placeholder="Parking, Lift, Power Backup, Security"
                value={amenities}
                onChangeText={setAmenities}
              />
            </>
          )}

          {step === 4 && (
            <>
              <Text style={styles.stepTitle}>4. Photos & Submit</Text>
              <TouchableOpacity style={styles.uploadBox} onPress={handlePickImage}>
                {imageUri ? (
                  <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
                ) : (
                  <Text style={{ color: Theme.colors.primary, fontWeight: '700' }}>
                    + Tap to Upload Property Photos
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}

          <View style={styles.navRow}>
            {step > 1 && (
              <TouchableOpacity style={styles.backBtn} onPress={() => setStep(step - 1)}>
                <Text style={{ fontWeight: '700', color: Theme.colors.text }}>Back</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.nextBtn}
              disabled={submitting}
              onPress={() => (step < 4 ? setStep(step + 1) : handleSubmitProperty())}
            >
              <Text style={{ color: '#FFF', fontWeight: '700' }}>
                {step < 4 ? 'Next Step →' : submitting ? 'Submitting...' : 'Submit Property'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  progressBar: { height: 5, backgroundColor: '#CBD5E1' },
  progressFill: { height: 5, backgroundColor: Theme.colors.accent },
  content: { padding: 16 },
  card: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, ...Theme.shadow },
  stepTitle: { fontSize: 18, fontWeight: '800', color: Theme.colors.text, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: Theme.colors.text, marginBottom: 6 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F1F5F9' },
  activeChip: { backgroundColor: Theme.colors.primary },
  uploadBox: {
    height: 150,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Theme.colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    backgroundColor: Theme.colors.primaryLight,
    overflow: 'hidden',
  },
  previewImage: { width: '100%', height: '100%' },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  backBtn: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: '#E2E8F0', alignItems: 'center' },
  nextBtn: { flex: 2, padding: 14, borderRadius: 10, backgroundColor: Theme.colors.primary, alignItems: 'center' },
});
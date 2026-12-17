import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';
import { apiRequest } from '../../config/api';
import { ENDPOINTS } from '../../config/config';

export interface EnquiryRecord {
  id?: number | string | null;
  name?: string | number | null;
  mobile?: string | number | null;
  budget?: string | number | null;
  property_id?: number | string | null;
  customer_category?: string | number | null;
  status?: string | number | null;
  created_at?: string | number | null;
  message?: string | number | null;
  property_type?: string | number | null;
  subscribed_amount?: string | number | null;
}

const PROPERTY_TYPES = ['Plot', 'Flat / Apartment', 'Villa', 'Independent House', 'Commercial'];

const toSafeText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
};

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [budget, setBudget] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [message, setMessage] = useState('');
  const [subscribeUpdates, setSubscribeUpdates] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchEnquiries = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);

      const json = await apiRequest<any>(ENDPOINTS.ENQUIRY, {
        method: 'GET',
      });

      if (json?.status === true && Array.isArray(json.data)) {
        setEnquiries(json.data);
      } else if (Array.isArray(json?.data)) {
        setEnquiries(json.data);
      } else {
        setErrorMsg(toSafeText(json?.message, 'Failed to load enquiry data.'));
      }
    } catch (err: any) {
      setErrorMsg(toSafeText(err?.message, 'Unable to connect to enquiry API.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, []);

  const resetForm = () => {
    setName('');
    setMobile('');
    setBudget('');
    setPropertyType('');
    setMessage('');
    setSubscribeUpdates(false);
  };

  const handleEnquirySubmit = async () => {
    const cleanName = toSafeText(name);
    const cleanMobile = toSafeText(mobile);

    if (!cleanName || !cleanMobile) {
      const msg = 'Please enter Your Name and Mobile Number.';
      setSubmitFeedback({ type: 'error', text: msg });
      Alert.alert('Required Fields', msg);
      return;
    }

    try {
      setSubmitting(true);
      setSubmitFeedback(null);

      const payload = {
        name: cleanName,
        mobile: cleanMobile,
        budget: toSafeText(budget),
        property_type: toSafeText(propertyType),
        customer_category: toSafeText(propertyType),
        message: toSafeText(message),
        subscribed_amount: subscribeUpdates ? '100' : '0',
        status: 'pending',
      };

      const data = await apiRequest<any>(ENDPOINTS.ENQUIRY, {
        method: 'POST',
        body: payload,
      });

      const isSuccess =
        data?.status === true ||
        data?.status === 'true' ||
        data?.success === true ||
        data?.success === 'true';

      if (isSuccess) {
        const successText = toSafeText(data?.message, 'Enquiry submitted successfully!');
        setSubmitFeedback({ type: 'success', text: successText });
        Alert.alert('Success', successText);
        resetForm();
        await fetchEnquiries();
      } else {
        const errText = toSafeText(
          data?.message || data?.error,
          'Could not submit enquiry. Please check server response.'
        );
        setSubmitFeedback({ type: 'error', text: errText });
        Alert.alert('Error', errText);
      }
    } catch (error: any) {
      const netErr = toSafeText(
        error?.message,
        'Unable to connect to enquiry API. Check CORS or network.'
      );
      setSubmitFeedback({ type: 'error', text: netErr });
      Alert.alert('Network Error', netErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Quick Enquiry" subtitle="Enter your details and we will call you back." />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.heading}>Quick Enquiry</Text>
            <TouchableOpacity onPress={resetForm}>
              <Ionicons name="close" size={22} color={Theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.subHeading}>
            Enter your details and we will call you back.
          </Text>

          {submitFeedback ? (
            <View
              style={[
                styles.feedbackBox,
                submitFeedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  submitFeedback.type === 'success'
                    ? styles.feedbackSuccessText
                    : styles.feedbackErrorText,
                ]}
              >
                {submitFeedback.text}
              </Text>
            </View>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="Your Name"
            value={name}
            onChangeText={setName}
          />

          <TextInput
            style={styles.input}
            placeholder="10 Digit Mobile Number"
            keyboardType="phone-pad"
            maxLength={15}
            value={mobile}
            onChangeText={setMobile}
          />

          <TextInput
            style={styles.input}
            placeholder="Budget"
            value={budget}
            onChangeText={setBudget}
          />

          <TextInput
            style={styles.input}
            placeholder="Select Property Type"
            value={propertyType}
            onChangeText={setPropertyType}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.typeChipRow}
          >
            {PROPERTY_TYPES.map((typeOption) => {
              const active = propertyType.toLowerCase() === typeOption.toLowerCase();
              return (
                <TouchableOpacity
                  key={typeOption}
                  style={[styles.typeChip, active && styles.typeChipActive]}
                  onPress={() => setPropertyType(typeOption)}
                >
                  <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                    {typeOption}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Message"
            multiline
            numberOfLines={4}
            value={message}
            onChangeText={setMessage}
          />

          <TouchableOpacity
            style={styles.subscribeBox}
            activeOpacity={0.8}
            onPress={() => setSubscribeUpdates((prev) => !prev)}
          >
            <View style={[styles.checkbox, subscribeUpdates && styles.checkboxChecked]}>
              {subscribeUpdates ? <Ionicons name="checkmark" size={14} color="#FFF" /> : null}
            </View>
            <View style={styles.subscribeTextWrap}>
              <Text style={styles.subscribeTitle}>Subscribe for updates (Fee: ₹100)</Text>
              <Text style={styles.subscribeNote}>
                Admin can change this subscription price anytime from backend.
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={resetForm} disabled={submitting}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.submitBtn}
              disabled={submitting}
              onPress={handleEnquirySubmit}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Enquiry Data ({enquiries.length})</Text>
            <TouchableOpacity style={styles.smallBtn} onPress={fetchEnquiries}>
              <Text style={styles.smallBtnText}>Refresh</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="small" color={Theme.colors.primary} />
            </View>
          ) : errorMsg ? (
            <View style={styles.centerState}>
              <Text style={styles.errorText}>{errorMsg}</Text>
              <TouchableOpacity style={styles.smallBtn} onPress={fetchEnquiries}>
                <Text style={styles.smallBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : enquiries.length === 0 ? (
            <View style={styles.centerState}>
              <Text style={styles.emptyText}>No enquiry records found.</Text>
            </View>
          ) : (
            enquiries.map((item, index) => {
              const itemId = toSafeText(item?.id, String(index));
              const displayName = toSafeText(item?.name, 'User');
              const displayMobile = toSafeText(item?.mobile, 'Not provided');
              const displayBudget = toSafeText(item?.budget, 'N/A');
              const displayType = toSafeText(
                item?.property_type || item?.customer_category,
                'General'
              );
              const displayMessage = toSafeText(item?.message);
              const displayStatus = toSafeText(item?.status, 'pending');
              const createdText = toSafeText(item?.created_at);

              return (
                <View key={`${itemId}-${index}`} style={styles.itemCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>
                      {displayName} (ID: {itemId})
                    </Text>
                    <Text style={styles.badgeText}>{displayStatus}</Text>
                  </View>

                  <Text style={styles.itemMeta}>Mobile: {displayMobile}</Text>
                  <Text style={styles.itemMeta}>Property Type: {displayType}</Text>
                  <Text style={styles.itemMeta}>Budget: {displayBudget}</Text>
                  {displayMessage ? (
                    <Text style={styles.itemMeta}>Message: {displayMessage}</Text>
                  ) : null}
                  {createdText ? <Text style={styles.itemTime}>{createdText}</Text> : null}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  content: { padding: 16, gap: 16 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    ...Theme.shadow,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  subHeading: {
    fontSize: 13,
    color: Theme.colors.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  feedbackBox: {
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  feedbackError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
  },
  feedbackSuccessText: {
    color: '#065F46',
  },
  feedbackErrorText: {
    color: '#991B1B',
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 12,
    fontSize: 14,
  },
  typeChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  typeChipActive: {
    backgroundColor: Theme.colors.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  typeChipTextActive: {
    color: '#FFF',
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  subscribeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    backgroundColor: '#FFF',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  subscribeTextWrap: { flex: 1 },
  subscribeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  subscribeNote: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: '#FFF',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  submitBtn: {
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  sectionCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    gap: 12,
    ...Theme.shadow,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smallBtn: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  centerState: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyText: {
    color: Theme.colors.textMuted,
    fontSize: 13,
  },
  itemCard: {
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.text,
  },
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
  itemMeta: {
    fontSize: 12,
    color: Theme.colors.textMuted,
  },
  itemTime: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
});
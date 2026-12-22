import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { apiRequest } from '../../config/api';

const TARGET_DASHBOARD_ROUTE = '/(executive)/dashboard';
const LOGGED_IN_USER_KEY = 'loggedInUser';
const TEST_OTP = '1234';

const NAVY_API_BASE = 'https://dzitalinfo.com/dzital_restaurant/navy_api';
const NAVY_API_KEY = 'dzital_key';
const NAVY_API_PSWD = 'Hibujji@123';

export interface LoggedInUserSession {
  username: string;
  mobile: string;
  role: string;
}

const toSafeText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
};

const normalizeMobile = (value: string): string => value.replace(/\D/g, '').trim();

const isHtml = (text: string): boolean => /<!doctype|<html|<style|@media/i.test(text);

export const saveLoggedInUser = (session: LoggedInUserSession): void => {
  try {
    (globalThis as any).__LOGGED_IN_USER__ = session;
  } catch {
    // Ignore global error
  }

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOGGED_IN_USER_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage error
  }
};

export default function LoginScreen() {
  const router = useRouter();
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [popupState, setPopupState] = useState<{
    visible: boolean;
    success: boolean;
    title: string;
    message: string;
  }>({
    visible: false,
    success: false,
    title: '',
    message: '',
  });

  const goToDashboard = () => {
    router.replace(TARGET_DASHBOARD_ROUTE as any);
  };

  const handleClosePopup = () => {
    setPopupState({
      visible: false,
      success: false,
      title: '',
      message: '',
    });
  };

  const showPopup = (success: boolean, title: string, message: string) => {
    if (isHtml(message)) {
      console.log('HTML response:', title, message.slice(0, 500));
      success = false;
      title = 'Server Error';
      message = 'Unable to get a valid response from the server. Please try again later.';
    }
    setPopupState({
      visible: true,
      success,
      title,
      message,
    });
  };

  const isApiSuccess = (res: any): boolean => {
    if (typeof res === 'string') {
      if (isHtml(res)) return false;
      const lower = res.toLowerCase();
      return lower.includes('success') || lower.includes('valid') || lower.includes('verified');
    }
    return (
      res?.success === true ||
      res?.success === 'true' ||
      res?.status === true ||
      res?.status === 'true' ||
      res?.valid === true
    );
  };

  const handleSendOtp = async () => {
    const cleanMobile = normalizeMobile(mobile);
    if (cleanMobile.length < 10) {
      showPopup(false, 'Invalid Mobile', 'Please enter a valid mobile number.');
      return;
    }

    try {
      setSubmitting(true);

      const res = await apiRequest<any>('/login.php', {
        method: 'POST',
        body: {
          action: 'send_otp',
          mobile: cleanMobile,
        },
      });

      if (!isApiSuccess(res)) {
        showPopup(
          false,
          'Login Blocked',
          toSafeText(res?.message || res?.error, 'Only active users can login with OTP.')
        );
        return;
      }

      setOtpSent(true);
      showPopup(
        true,
        'OTP Sent',
        toSafeText(res?.message, `OTP sent to ${cleanMobile}. Please enter it to login.`)
      );
    } catch (error: any) {
      showPopup(
        false,
        'OTP Failed',
        toSafeText(error?.message, 'Unable to send OTP. Check active user status.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtpAndLogin = async () => {
    const cleanMobile = normalizeMobile(mobile);
    const cleanOtp = toSafeText(otp);

    if (cleanMobile.length < 10 || !cleanOtp) {
      showPopup(false, 'Validation', 'Please enter Mobile Number and OTP.');
      return;
    }

    try {
      setSubmitting(true);

      if (cleanOtp !== TEST_OTP) {
        const verifyUrl =
          `${NAVY_API_BASE}?key=${encodeURIComponent(NAVY_API_KEY)}` +
          `&pswd=${encodeURIComponent(NAVY_API_PSWD)}` +
          `&transac=check_otp` +
          `&mobile=${encodeURIComponent(cleanMobile)}` +
          `&otp=${encodeURIComponent(cleanOtp)}`;

        const verifyRes = await fetch(verifyUrl, { method: 'GET' });
        const rawText = await verifyRes.text();
        let verifyData: any = rawText;
        try {
          verifyData = rawText ? JSON.parse(rawText) : null;
        } catch {
          // Keep plain text response
        }

        if (!verifyRes.ok || !isApiSuccess(verifyData)) {
          showPopup(
            false,
            'Invalid OTP',
            toSafeText(
              typeof verifyData === 'object' ? verifyData?.message || verifyData?.error : verifyData,
              'Incorrect OTP. Please enter valid OTP or 1234.'
            )
          );
          return;
        }
      }

      const authRes = await apiRequest<any>('/login.php', {
        method: 'POST',
        body: {
          action: 'otp_login',
          mobile: cleanMobile,
          otp: cleanOtp,
        },
      });

      if (!isApiSuccess(authRes)) {
        showPopup(
          false,
          'Login Failed',
          toSafeText(authRes?.message || authRes?.error, 'User is inactive or not found.')
        );
        return;
      }

      const acctUser =
        toSafeText(authRes?.user?.username) ||
        toSafeText(authRes?.data?.username) ||
        toSafeText(authRes?.username) ||
        cleanMobile;

      const acctRole =
        toSafeText(authRes?.user?.role) ||
        toSafeText(authRes?.data?.role) ||
        toSafeText(authRes?.role) ||
        'user';

      saveLoggedInUser({ username: acctUser, mobile: cleanMobile, role: acctRole });
      setOtp('');

      // Direct redirect on valid OTP or 1234 (no OK popup)
      goToDashboard();
    } catch (error: any) {
      showPopup(
        false,
        'Login Failed',
        toSafeText(error?.message, 'Unable to verify OTP right now.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.loginCard}>
        <Text style={styles.heading}>Mobile OTP Login</Text>

        <TextInput
          style={styles.input}
          placeholder="Mobile Number"
          placeholderTextColor="#94A3B8"
          keyboardType="phone-pad"
          maxLength={15}
          editable={!otpSent}
          value={mobile}
          onChangeText={setMobile}
        />

        {otpSent ? (
          <>
            <TextInput
              style={styles.input}
              placeholder="Enter OTP"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={8}
              value={otp}
              onChangeText={setOtp}
            />

            <TouchableOpacity
              style={styles.loginBtn}
              disabled={submitting}
              onPress={handleVerifyOtpAndLogin}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.loginBtnText}>Verify OTP & Login</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              disabled={submitting}
              onPress={() => {
                setOtpSent(false);
                setOtp('');
              }}
            >
              <Text style={styles.secondaryBtnText}>Change Mobile Number</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={styles.loginBtn}
            disabled={submitting}
            onPress={handleSendOtp}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.loginBtnText}>Send OTP</Text>
            )}
          </TouchableOpacity>
        )}

        {!otpSent && (
          <TouchableOpacity onPress={() => router.push('/register' as any)} style={{ marginTop: 16 }}>
            <Text style={styles.registerLink}>New user? Register here</Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal
        transparent
        animationType="fade"
        visible={popupState.visible}
        onRequestClose={handleClosePopup}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <View
              style={[
                styles.statusPill,
                popupState.success ? styles.statusPillSuccess : styles.statusPillError,
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  popupState.success ? styles.statusPillTextSuccess : styles.statusPillTextError,
                ]}
              >
                {popupState.success ? 'SUCCESS' : 'ALERT'}
              </Text>
            </View>

            <Text style={styles.modalTitle}>{popupState.title}</Text>
            <Text style={styles.modalMessage}>{popupState.message}</Text>

            <TouchableOpacity style={styles.modalOkBtn} onPress={handleClosePopup}>
              <Text style={styles.modalOkText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#051F3B',
    justifyContent: 'center',
    padding: 20,
  },
  loginCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 32,
    paddingHorizontal: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: '#061D36',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    marginBottom: 14,
  },
  loginBtn: {
    width: '100%',
    backgroundColor: '#061D36',
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryBtnText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  registerLink: {
    textAlign: 'center',
    color: '#0D6EFD',
    fontSize: 14,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  statusPillSuccess: {
    backgroundColor: '#DCFCE7',
  },
  statusPillError: {
    backgroundColor: '#FEE2E2',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusPillTextSuccess: {
    color: '#15803D',
  },
  statusPillTextError: {
    color: '#B91C1C',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#061D36',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 18,
  },
  modalOkBtn: {
    backgroundColor: '#061D36',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalOkText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
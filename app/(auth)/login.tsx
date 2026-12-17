import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { apiRequest } from '../../config/api';

const TARGET_DASHBOARD_ROUTE = '/(user)/listings';
const LOGGED_IN_USER_KEY = 'loggedInUser';

export interface LoggedInUserSession {
  username: string;
  role: string;
}

const toSafeText = (value: unknown, fallback = ''): string => {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
};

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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [popupState, setPopupState] = useState<{
    visible: boolean;
    success: boolean;
    title: string;
    message: string;
    redirectOnClose: boolean;
  }>({
    visible: false,
    success: false,
    title: '',
    message: '',
    redirectOnClose: false,
  });

  const goToDashboard = () => {
    router.replace(TARGET_DASHBOARD_ROUTE as any);
  };

  const handleClosePopup = () => {
    const shouldGo = popupState.redirectOnClose;
    setPopupState({
      visible: false,
      success: false,
      title: '',
      message: '',
      redirectOnClose: false,
    });
    if (shouldGo) {
      goToDashboard();
    }
  };

  const showPopup = (
    success: boolean,
    title: string,
    message: string,
    redirectOnClose = false
  ) => {
    setPopupState({
      visible: true,
      success,
      title,
      message,
      redirectOnClose,
    });
    Alert.alert(title, message, [
      {
        text: 'OK',
        onPress: () => {
          setPopupState({
            visible: false,
            success: false,
            title: '',
            message: '',
            redirectOnClose: false,
          });
          if (redirectOnClose) {
            goToDashboard();
          }
        },
      },
    ]);
  };

  const handleLogin = async () => {
    const cleanUsername = toSafeText(username);
    const cleanPassword = password;

    if (!cleanUsername || !cleanPassword.trim()) {
      showPopup(false, 'Login Failed', 'Please enter both Username and Password.', false);
      return;
    }

    try {
      setSubmitting(true);

      // Direct ga login.php ki username & password pampadam
      const authRes = await apiRequest<any>('/login.php', {
        method: 'POST',
        body: {
          username: cleanUsername,
          password: cleanPassword,
        },
      });

      const isSuccess =
        authRes?.success === true ||
        authRes?.success === 'true' ||
        authRes?.status === true ||
        authRes?.status === 'true';

      if (!isSuccess) {
        showPopup(
          false,
          'Login Failed',
          toSafeText(authRes?.message, 'Invalid login or inactive user'),
          false
        );
        return;
      }

      const acctUser =
        toSafeText(authRes?.user?.username) ||
        toSafeText(authRes?.data?.username) ||
        toSafeText(authRes?.username) ||
        cleanUsername;

      const acctRole =
        toSafeText(authRes?.user?.role) ||
        toSafeText(authRes?.data?.role) ||
        toSafeText(authRes?.role) ||
        'user';

      saveLoggedInUser({ username: acctUser, role: acctRole });
      setPassword('');

      showPopup(
        true,
        'Login Successful',
        toSafeText(authRes?.message, `Welcome ${acctUser} (${acctRole}). Redirecting to dashboard...`),
        true
      );

      setTimeout(() => {
        setPopupState((prev) => {
          if (prev.visible && prev.redirectOnClose) {
            goToDashboard();
          }
          return {
            visible: false,
            success: false,
            title: '',
            message: '',
            redirectOnClose: false,
          };
        });
      }, 900);
    } catch (error: any) {
      showPopup(
        false,
        'Login Failed',
        toSafeText(error?.message, 'Invalid login or inactive user'),
        false
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.loginCard}>
        <Text style={styles.heading}>Admin Login</Text>

        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#94A3B8"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={styles.loginBtn}
          disabled={submitting}
          onPress={handleLogin}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.loginBtnText}>Login</Text>
          )}
        </TouchableOpacity>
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
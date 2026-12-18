import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { Theme } from '../../constants/theme';
import { useMenu } from './MenuContext';

const LOGGED_IN_USER_KEY = 'loggedInUser';

const readLoggedInUsername = (): string => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(LOGGED_IN_USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.username) {
          return String(parsed.username).trim();
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const globalUser = (globalThis as any).__LOGGED_IN_USER__;
  if (globalUser?.username) {
    return String(globalUser.username).trim();
  }

  return '';
};

const readLoggedInRole = (): string => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(LOGGED_IN_USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.role) return String(parsed.role).trim();
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return String((globalThis as any).__LOGGED_IN_USER__?.role || '').trim();
};

const clearLoggedInUsername = (): void => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(LOGGED_IN_USER_KEY);
    }
  } catch {
    // Ignore storage remove errors
  }

  try {
    delete (globalThis as any).__LOGGED_IN_USER__;
  } catch {
    // Ignore
  }
};

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const { openMenu } = useMenu();
  const router = useRouter();
  const pathname = usePathname();
  const [loggedInUser, setLoggedInUser] = useState<string>('');
  const [loggedInRole, setLoggedInRole] = useState<string>('');

  useEffect(() => {
    setLoggedInUser(readLoggedInUsername());
    setLoggedInRole(readLoggedInRole());
  }, [pathname]);

  const handleLogout = () => {
    clearLoggedInUsername();
    setLoggedInUser('');
    setLoggedInRole('');
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.iconBtn} onPress={openMenu}>
        <Ionicons name="menu-outline" size={24} color={Theme.colors.darkText} />
      </TouchableOpacity>

      <View style={styles.center}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? (
          <View style={styles.subRow}>
            <Ionicons name="location-outline" size={12} color={Theme.colors.textMuted} />
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.rightGroup}>
        {loggedInUser ? (
          <View style={styles.userBadge}>
            <Text style={styles.userBadgeText}>
              {loggedInUser}
              {loggedInRole ? ` (${loggedInRole})` : ''}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Theme.colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userBadge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  userBadgeText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center' },
  title: { color: Theme.colors.darkText, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  subtitle: { color: Theme.colors.textMuted, fontSize: 11, fontWeight: '500' },
});
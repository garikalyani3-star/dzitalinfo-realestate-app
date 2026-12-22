import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Theme } from '../../constants/theme';
import { useMenu } from './MenuContext';

const getLoggedInRole = (): string => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('loggedInUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        return String(parsed?.role || '').trim().toLowerCase();
      }
    }
  } catch {
    // Ignore storage read error
  }
  return String((globalThis as any).__LOGGED_IN_USER__?.role || '').trim().toLowerCase();
};

export function Sidebar() {
  const router = useRouter();
  const { isOpen, closeMenu } = useMenu();
  const [masterOpen, setMasterOpen] = useState(true);
  const [role, setRole] = useState<string>(() => getLoggedInRole());

  useEffect(() => {
    setRole(getLoggedInRole());
  }, [isOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncRole = () => setRole(getLoggedInRole());
    window.addEventListener('storage', syncRole);
    return () => window.removeEventListener('storage', syncRole);
  }, []);

  const isAdmin = role === 'admin' || getLoggedInRole() === 'admin';

  const nav = (path: string) => {
    closeMenu();
    requestAnimationFrame(() => {
      router.replace(path as any);
    });
  };

  const handleLogout = () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('loggedInUser');
      }
      delete (globalThis as any).__LOGGED_IN_USER__;
    } catch {
      // Ignore storage error
    }
    setRole('');
    closeMenu();
    router.replace('/(auth)/login');
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={closeMenu}>
      <View style={styles.overlay}>
        <View style={styles.drawer}>
          <ScrollView contentContainerStyle={styles.scrollBody}>
            <View style={styles.brand}>
              <View style={styles.logoBox}>
                <Ionicons name="business" size={22} color="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.brandText}>DZITALINFO</Text>
                <Text style={styles.brandSub}>Real Estate Portal</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={closeMenu}>
                <Ionicons name="close" size={20} color={Theme.colors.darkText} />
              </TouchableOpacity>
            </View>

            {/* 1. Dashboard */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(executive)/dashboard')}>
              <View style={[styles.iconWrap, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="grid-outline" size={18} color={Theme.colors.primary} />
              </View>
              <Text style={styles.itemText}>Dashboard</Text>
            </TouchableOpacity>

                       {/* 2. Master -> Users (admin only) */}
            {isAdmin && (
              <>
                <TouchableOpacity style={styles.item} onPress={() => setMasterOpen(!masterOpen)}>
                  <View style={[styles.iconWrap, { backgroundColor: '#FEF3C7' }]}>
                    <Ionicons name="folder-open-outline" size={18} color="#D97706" />
                  </View>
                  <Text style={styles.itemText}>Master</Text>
                  <Ionicons
                    name={masterOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={Theme.colors.textMuted}
                  />
                </TouchableOpacity>

                {masterOpen && (
                  <View style={styles.subMenu}>
                    <TouchableOpacity style={styles.subItem} onPress={() => nav('/(user)/users')}>
                      <Text style={styles.subText}>• Users</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            {/* 3. Search Property */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(user)/search-property')}>
              <View style={[styles.iconWrap, { backgroundColor: Theme.colors.accentLight }]}>
                <Ionicons name="search-outline" size={18} color={Theme.colors.accent} />
              </View>
              <Text style={styles.itemText}>Search Property</Text>
            </TouchableOpacity>

            {/* 4. My Property */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(user)/add-property')}>
              <View style={[styles.iconWrap, { backgroundColor: Theme.colors.accentLight }]}>
                <Ionicons name="add-circle-outline" size={18} color={Theme.colors.accent} />
              </View>
              <Text style={styles.itemText}>My Property</Text>
            </TouchableOpacity>

            {/* 5. My Leads */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(user)/listings')}>
              <View style={[styles.iconWrap, { backgroundColor: Theme.colors.accentLight }]}>
                <Ionicons name="people-outline" size={18} color={Theme.colors.accent} />
              </View>
              <Text style={styles.itemText}>My Leads</Text>
            </TouchableOpacity>

            {/* 6. Sales */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(executive)/manage-listings')}>
              <View style={[styles.iconWrap, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="trending-up-outline" size={18} color="#7C3AED" />
              </View>
              <Text style={styles.itemText}>Sales</Text>
            </TouchableOpacity>

            {/* 7. Payments and Reports */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(executive)/verify-property')}>
              <View style={[styles.iconWrap, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="document-text-outline" size={18} color="#059669" />
              </View>
              <Text style={styles.itemText}>Payments and Reports</Text>
            </TouchableOpacity>
                        {/* My Incentives */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(user)/my-incentives')}>
              <View style={[styles.iconWrap, { backgroundColor: '#FFF7ED' }]}>
                <Ionicons name="trophy-outline" size={18} color="#EA580C" />
              </View>
              <Text style={styles.itemText}>My Incentives</Text>
            </TouchableOpacity>

                        {/* 8. My Profile */}
            <TouchableOpacity style={styles.item} onPress={() => nav('/(user)/profile')}>
              <View style={[styles.iconWrap, { backgroundColor: '#FFF7ED' }]}>
                <Ionicons name="person-outline" size={18} color="#EA580C" />
              </View>
              <Text style={styles.itemText}>My Profile</Text>
            </TouchableOpacity>
             </ScrollView>

          {/* 9. Logout */}
          <View style={styles.logoutSection}>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#DC2626" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Pressable style={styles.backdrop} onPress={closeMenu} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(15, 23, 42, 0.35)' },
  drawer: {
    width: 285,
    backgroundColor: '#FFFFFF',
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: Theme.colors.border,
  },
  scrollBody: { paddingBottom: 20 },
  backdrop: { flex: 1 },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderColor: Theme.colors.border,
    gap: 12,
  },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { color: Theme.colors.darkText, fontSize: 16, fontWeight: '800', letterSpacing: 0.4 },
  brandSub: { color: Theme.colors.textMuted, fontSize: 11, fontWeight: '500' },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 18, gap: 12 },
  iconWrap: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  itemText: { color: Theme.colors.darkText, fontSize: 14, fontWeight: '600', flex: 1 },
  subMenu: {
    paddingLeft: 62,
    backgroundColor: '#F8FAFC',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  subItem: { paddingVertical: 8 },
  subText: { color: Theme.colors.textMuted, fontSize: 13, fontWeight: '600' },
  logoutSection: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    backgroundColor: '#FFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 12,
    borderRadius: 10,
  },
  logoutText: { color: '#DC2626', fontSize: 14, fontWeight: '700' },
});
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Theme } from '../../constants/theme';
import { useMenu } from './MenuContext';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const { openMenu } = useMenu();
  const router = useRouter();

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
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() => router.replace('/(auth)/login')}
      >
        <Ionicons name="log-out-outline" size={20} color="#DC2626" />
      </TouchableOpacity>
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

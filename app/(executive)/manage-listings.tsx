import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

export default function ManageListingsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Header title="Manage Listings" subtitle="Assigned Properties & Leads" />
      <View style={styles.center}>
        <Ionicons name="time-outline" size={56} color={Theme.colors.primary} />
        <Text style={styles.title}>Coming Soon</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  title: { fontSize: 22, fontWeight: '800', color: Theme.colors.text },
});
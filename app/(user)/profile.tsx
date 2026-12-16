import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/layout/Header';
import { Theme } from '../../constants/theme';

export default function ProfileScreen() {
  const [whatsapp, setWhatsapp] = useState(true);

  return (
    <SafeAreaView style={styles.container}>
      <Header title="My Profile" subtitle="Manage Personal Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatarCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={36} color="#FFF" />
          </View>
          <Text style={styles.name}>Rahul Sharma</Text>
          <Text style={styles.verified}>✓ Verified Property Owner</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} defaultValue="Rahul Sharma" />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput style={styles.input} defaultValue="+91 98765 43210" />

          <Text style={styles.label}>Preferred City</Text>
          <TextInput style={styles.input} defaultValue="Vizianagaram, AP" />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Receive WhatsApp Lead Alerts</Text>
            <Switch value={whatsapp} onValueChange={setWhatsapp} trackColor={{ true: Theme.colors.accent }} />
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={() => Alert.alert('Updated', 'Profile changes saved!')}>
            <Text style={styles.saveText}>Update Profile</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  content: { padding: 16 },
  avatarCard: { alignItems: 'center', backgroundColor: '#FFF', borderRadius: 16, padding: 20, marginBottom: 16, ...Theme.shadow },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: Theme.colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  name: { fontSize: 18, fontWeight: '800', color: Theme.colors.text },
  verified: { fontSize: 12, fontWeight: '700', color: Theme.colors.accent, marginTop: 4 },
  card: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, ...Theme.shadow },
  label: { fontSize: 12, fontWeight: '700', color: Theme.colors.text, marginBottom: 6 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 10, padding: 12, marginBottom: 14 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  switchLabel: { fontSize: 14, fontWeight: '600', color: Theme.colors.text },
  saveBtn: { backgroundColor: Theme.colors.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  saveText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});

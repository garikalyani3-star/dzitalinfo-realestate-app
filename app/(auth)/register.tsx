import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ENDPOINTS, getApiUrl } from '../../config/config';

const USERS_ENDPOINT = ENDPOINTS.ADMIN_USERS || '/users.php';


export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
    const [popup, setPopup] = useState({ visible: false, success: false, title: '', message: '' });

  const showPopup = (success: boolean, title: string, message: string) =>
    setPopup({ visible: true, success, title, message });

  const closePopup = () => {
    const wasSuccess = popup.success;
    setPopup({ visible: false, success: false, title: '', message: '' });
    if (wasSuccess) router.replace('/login');
  };

    const submit = async () => {
    if (!name.trim() || mobile.trim().length !== 10) {
      showPopup(false, 'Invalid Details', 'Please enter your name and a valid 10 digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${getApiUrl(USERS_ENDPOINT)}?action=register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', name: name.trim(), mobile: mobile.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
      setName('');
      setMobile('');
      showPopup(
        true,
        'Registration Submitted',
        'Your registration request has been sent to the admin. You can log in once it is approved.'
      );
    } catch (e: any) {
      showPopup(false, 'Registration Failed', e?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <View style={s.screen}>
      <View style={s.card}>
        <Text style={s.title}>User Registration</Text>
        <TextInput style={s.input} placeholder="Name" placeholderTextColor="#94A3B8"
          value={name} onChangeText={setName} />
        <TextInput style={s.input} placeholder="Mobile Number" placeholderTextColor="#94A3B8"
          keyboardType="phone-pad" maxLength={10} value={mobile} onChangeText={setMobile} />
        <TouchableOpacity style={[s.btn, loading && { opacity: 0.7 }]} onPress={submit} disabled={loading}>
          <Text style={s.btnText}>{loading ? 'Submitting...' : 'Submit'}</Text>
        </TouchableOpacity>
                <TouchableOpacity onPress={() => router.replace('/login')}>
          <Text style={s.link}>Back to Login</Text>
        </TouchableOpacity>
      </View>

      <Modal transparent animationType="fade" visible={popup.visible} onRequestClose={closePopup}>
        <View style={s.backdrop}>
          <View style={s.modalBox}>
            <View style={[s.pill, popup.success ? s.pillOk : s.pillErr]}>
              <Text style={[s.pillText, popup.success ? s.pillTextOk : s.pillTextErr]}>
                {popup.success ? 'SUCCESS' : 'ALERT'}
              </Text>
            </View>
            <Text style={s.modalTitle}>{popup.title}</Text>
            <Text style={s.modalMsg}>{popup.message}</Text>
            <TouchableOpacity style={s.okBtn} onPress={closePopup}>
              <Text style={s.okText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#031E3C', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 520 },
  title: { fontSize: 28, fontWeight: '800', color: '#0B1F3A', textAlign: 'center', marginBottom: 24 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 14, fontSize: 16, marginBottom: 16 },
  btn: { backgroundColor: '#0B1F3A', padding: 16, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { textAlign: 'center', marginTop: 16, color: '#0D6EFD', fontWeight: '600' },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalBox: { width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 14, padding: 22, alignItems: 'center' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginBottom: 10 },
  pillOk: { backgroundColor: '#DCFCE7' },
  pillErr: { backgroundColor: '#FEE2E2' },
  pillText: { fontSize: 11, fontWeight: '800' },
  pillTextOk: { color: '#15803D' },
  pillTextErr: { color: '#B91C1C' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#061D36', marginBottom: 8, textAlign: 'center' },
  modalMsg: { fontSize: 14, color: '#475569', textAlign: 'center', marginBottom: 18 },
  okBtn: { backgroundColor: '#061D36', paddingHorizontal: 28, paddingVertical: 10, borderRadius: 8 },
  okText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
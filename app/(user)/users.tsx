import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMenu } from '../../components/layout/MenuContext';
import { ENDPOINTS, getApiUrl } from '../../config/config';

type UserStatus = 'active' | 'inactive';

interface AdminUser {
  id: number | string;
  username?: string;
  name?: string;
  password?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  role: string;
  status: UserStatus | string;
  approval_status?: 'pending' | 'approved' | string;
}

const USERS_ENDPOINT = ENDPOINTS.ADMIN_USERS || '/users.php';

function notify(title: string, msg: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}: ${msg}`);
  } else {
    Alert.alert(title, msg);
  }
}

async function callUsersApi(suffix = '', init?: RequestInit) {
  const url = `${getApiUrl(USERS_ENDPOINT)}${suffix}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `HTTP ${res.status}`);
  }
  return data;
}

export default function AdminUsersScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const { openMenu } = useMenu();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [status, setStatus] = useState<UserStatus>('active');
  const [role, setRole] = useState<string>('admin');

  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editStatus, setEditStatus] = useState<UserStatus>('active');
  const [editRole, setEditRole] = useState<string>('staff');

  const loadUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res: any = await callUsersApi('', { method: 'GET' });
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.users)
            ? res.users
            : [];
      setUsers(list);
    } catch (e: any) {
      notify('Error', e?.message || 'Failed to load users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(false);
  }, [loadUsers]);

  const handleAddUser = async () => {
    if (!name.trim() || !password.trim()) {
      notify('Validation', 'Name and Password are required.');
      return;
    }
    setSaving(true);
    try {
      await callUsersApi('', {
        method: 'POST',
        body: JSON.stringify({
          username: name.trim(),
          name: name.trim(),
          mobile: mobile.trim(),
          phone: mobile.trim(),
          password: password.trim(),
          status,
          role,
          approval_status: 'approved',
        }),
      });
      setName('');
      setPassword('');
      setMobile('');
      setStatus('active');
      setRole('admin');
      await loadUsers(true);
    } catch (e: any) {
      notify('Error', e?.message || 'Could not add user');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (u: AdminUser) => {
    setEditingUser(u);
    setEditName(u.username || u.name || '');
    setEditMobile(u.mobile || u.phone || '');
    setEditPassword(u.password || '');
    setEditStatus(String(u.status).toLowerCase() === 'inactive' ? 'inactive' : 'active');
    setEditRole(u.role || 'staff');
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        id: editingUser.id,
        username: editName.trim(),
        name: editName.trim(),
        mobile: editMobile.trim(),
        phone: editMobile.trim(),
        status: editStatus,
        role: editRole,
      };
      if (editPassword.trim()) payload.password = editPassword.trim();

      await callUsersApi('', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setEditingUser(null);
      await loadUsers(true);
    } catch (e: any) {
      notify('Error', e?.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  };
  
    const handleApprove = async (u: AdminUser) => {
    try {
      await callUsersApi('', {
        method: 'PUT',
        body: JSON.stringify({ id: u.id, approval_status: 'approved' }),
      });
      await loadUsers(true);
    } catch (e: any) {
      notify('Error', e?.message || 'Failed to approve user');
    }
  };

  const handleDelete = async (u: AdminUser) => {
    const label = u.username || u.name || String(u.id);
    const runDelete = async () => {
      try {
        await callUsersApi(`?id=${encodeURIComponent(String(u.id))}`, {
          method: 'DELETE',
        });
        await loadUsers(true);
      } catch (e: any) {
        notify('Error', e?.message || 'Failed to delete user');
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Delete "${label}"?`)) await runDelete();
      return;
    }
    Alert.alert('Delete User', `Delete "${label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: runDelete },
    ]);
  };

  const renderSelectRow = (
    value: string,
    options: { label: string; val: string }[],
    onChange: (val: string) => void
  ) => (
    <View style={styles.optionRow}>
      {options.map((opt) => {
        const active = value.toLowerCase() === opt.val.toLowerCase();
        return (
          <TouchableOpacity
            key={opt.val}
            style={[styles.optionChip, active && styles.optionChipActive]}
            onPress={() => onChange(opt.val)}
          >
            <Text style={[styles.optionText, active && styles.optionTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={openMenu} style={styles.menuBtn}>
          <Ionicons name="menu" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Users Management</Text>
      </View>

      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.pageContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadUsers(true)} />}
      >
        <Text style={styles.pageTitle}>Add New User</Text>

        <View style={styles.formCard}>
          <View style={[styles.grid, isWide && styles.gridWide]}>
                        <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter Password"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
              />
            </View>
            <View style={styles.field}>
  <Text style={styles.label}>Name</Text>
  <TextInput
    style={styles.input}
    placeholder="Enter Name"
    placeholderTextColor="#94A3B8"
    value={name}
    onChangeText={setName}
  />
</View>
            <View style={styles.field}>
              <Text style={styles.label}>Mobile Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter Mobile Number"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                maxLength={15}
                value={mobile}
                onChangeText={setMobile}
              />
            </View>
          </View>

          <View style={[styles.grid, isWide && styles.gridWide, { marginTop: 18 }]}>
            <View style={styles.field}>
              <Text style={styles.label}>Status</Text>
              {renderSelectRow(
                status,
                [
                  { label: 'Active', val: 'active' },
                  { label: 'Inactive', val: 'inactive' },
                ],
                (v) => setStatus(v as UserStatus)
              )}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Role</Text>
              {renderSelectRow(
                role,
                [
                  { label: 'Admin', val: 'admin' },
                  { label: 'Staff', val: 'staff' },
                  { label: 'Executive', val: 'executive' },
                  { label: 'User', val: 'user' },
                ],
                setRole
              )}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, saving && { opacity: 0.7 }]}
            onPress={handleAddUser}
            disabled={saving}
          >
            <Text style={styles.primaryBtnText}>{saving ? 'Saving...' : 'Add User'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tableCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View style={{ minWidth: 1050, width: '100%' }}>
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { flex: 1.3 }]}>Name</Text>
                <Text style={[styles.th, { flex: 1.2 }]}>Mobile</Text>
                <Text style={[styles.th, { flex: 1.0 }]}>Password</Text>
                <Text style={[styles.th, { flex: 1.0 }]}>Status</Text>
                <Text style={[styles.th, { flex: 1.0 }]}>Role</Text>
                <Text style={[styles.th, { flex: 1.6 }]}>Approval</Text>
                <Text style={[styles.th, { width: 170 }]}>Actions</Text>
              </View>

              {loading ? (
                <View style={{ padding: 28 }}>
                  <ActivityIndicator color="#0D6EFD" />
                </View>
              ) : users.length === 0 ? (
                <Text style={styles.empty}>No users found.</Text>
              ) : (
                users.map((u) => {
                  const isActive = String(u.status).toLowerCase() === 'active';
                  const displayName = u.username || u.name || u.email || `#${u.id}`;
                  return (
                    <View key={String(u.id)} style={styles.tableRow}>
                      <Text style={[styles.td, { flex: 1.3 }]}>{displayName}</Text>
                      <Text style={[styles.td, { flex: 1.2 }]}>{u.mobile || u.phone || '-'}</Text>
                      <Text style={[styles.td, { flex: 1.0 }]}>{u.password || '-'}</Text>
                      <View style={{ flex: 1.0 }}>
                        <View style={[styles.pill, isActive ? styles.pillActive : styles.pillInactive]}>
                          <Text
                            style={[
                              styles.pillText,
                              isActive ? styles.pillTextActive : styles.pillTextInactive,
                            ]}
                          >
                            {isActive ? 'Active' : 'Inactive'}
                          </Text>
                        </View>
                      </View>
                                            <Text style={[styles.td, { flex: 1.0 }]}>{u.role}</Text>
                      <View style={{ flex: 1.6, paddingRight: 12 }}>
  {u.approval_status === 'pending' ? (
    <View style={styles.approvalRow}>
      <View style={[styles.pill, styles.pillPending]}>
        <Text style={[styles.pillText, styles.pillTextPending]}>Pending</Text>
      </View>
      <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(u)}>
        <Text style={styles.btnText}>Approve</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View style={[styles.pill, styles.pillActive]}>
      <Text style={[styles.pillText, styles.pillTextActive]}>Approved</Text>
    </View>
  )}
</View>
                      <View style={[styles.actions, { width: 170 }]}>
                        
                        <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(u)}>
                          <Text style={styles.btnText}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(u)}>
                          <Text style={styles.btnText}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>

        <Modal
          visible={!!editingUser}
          transparent
          animationType="fade"
          onRequestClose={() => setEditingUser(null)}
        >
          <View style={styles.backdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Edit User</Text>
              <Text style={styles.label}>Name</Text>
              <TextInput style={styles.input} value={editName} onChangeText={setEditName} />
              <Text style={[styles.label, { marginTop: 12 }]}>Mobile Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter Mobile Number"
                keyboardType="phone-pad"
                maxLength={15}
                value={editMobile}
                onChangeText={setEditMobile}
              />
              <Text style={[styles.label, { marginTop: 12 }]}>New Password (optional)</Text>
              <TextInput
  style={styles.input}
  placeholder="Leave blank to keep unchanged"
  value={editPassword}
  onChangeText={setEditPassword}
/>
              <Text style={[styles.label, { marginTop: 12 }]}>Status</Text>
              {renderSelectRow(
                editStatus,
                [
                  { label: 'Active', val: 'active' },
                  { label: 'Inactive', val: 'inactive' },
                ],
                (v) => setEditStatus(v as UserStatus)
              )}
              <Text style={[styles.label, { marginTop: 12 }]}>Role</Text>
              {renderSelectRow(
                editRole,
                [
                  { label: 'Admin', val: 'admin' },
                  { label: 'Staff', val: 'staff' },
                  { label: 'Executive', val: 'executive' },
                  { label: 'User', val: 'user' },
                ],
                setEditRole
              )}
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditingUser(null)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleUpdateUser} disabled={saving}>
                  <Text style={styles.primaryBtnText}>{saving ? 'Updating...' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F7FA' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  menuBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  page: { flex: 1, backgroundColor: '#F5F7FA' },
  pageContent: { padding: 24, paddingBottom: 48, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  pageTitle: { fontSize: 30, fontWeight: '700', color: '#111827', marginBottom: 18 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 24,
  },
  grid: { gap: 16 },
  gridWide: { flexDirection: 'row' },
  field: { flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  optionRow: { flexDirection: 'row', gap: 10 },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  optionChipActive: { backgroundColor: '#0D6EFD', borderColor: '#0D6EFD' },
  optionText: { fontSize: 14, fontWeight: '600', color: '#334155' },
  optionTextActive: { color: '#FFFFFF' },
  primaryBtn: {
    marginTop: 20,
    alignSelf: 'flex-start',
    backgroundColor: '#0D6EFD',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  th: { fontSize: 15, fontWeight: '700', color: '#111827' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  td: { fontSize: 15, color: '#1F2937' },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  pillActive: { backgroundColor: '#D1FAE5' },
  pillInactive: { backgroundColor: '#FEE2E2' },
  pillText: { fontSize: 13, fontWeight: '600' },
  pillTextActive: { color: '#065F46' },
  pillTextInactive: { color: '#991B1B' },
  pillPending: { backgroundColor: '#FEF3C7' },
  pillTextPending: { color: '#92400E' },
  approveBtn: { backgroundColor: '#16A34A', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  approvalRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { flexDirection: 'row', gap: 8 },
  editBtn: { backgroundColor: '#0D6EFD', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  deleteBtn: { backgroundColor: '#DC3545', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  empty: { padding: 24, textAlign: 'center', color: '#64748B' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 22,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 14 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20 },
  cancelBtn: {
  paddingHorizontal: 18,
  paddingVertical: 11,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#CBD5E1',
  alignItems: 'center',
  justifyContent: 'center',
},
  cancelText: { color: '#334155', fontWeight: '600', whiteSpace: 'nowrap' as any },
});
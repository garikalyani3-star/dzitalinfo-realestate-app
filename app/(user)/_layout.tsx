import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/theme';

export default function UserTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: Theme.colors.primary }}>
      <Tabs.Screen
        name="listings"
        options={{
          title: 'Listings',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="add-property"
        options={{
          title: 'Add Property',
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" size={size + 4} color={color} />,
        }}
      />
      <Tabs.Screen
        name="search-property"
        options={{
          href: null, // Bottom tab bar lo hide chestundi; Sidebar nundi open avtundi
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
            <Tabs.Screen
        name="users"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="my-incentives"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
import { Slot, useSegments } from 'expo-router';
import { MenuProvider } from '../components/layout/MenuContext';
import { Sidebar } from '../components/layout/Sidebar';

function AppShell() {
  const segments = useSegments();
  const isAuthScreen = segments[0] === '(auth)';

  return (
    <>
      {!isAuthScreen && <Sidebar />}
      <Slot />
    </>
  );
}

export default function RootLayout() {
  return (
    <MenuProvider>
      <AppShell />
    </MenuProvider>
  );
}

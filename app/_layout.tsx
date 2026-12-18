import { Slot, useSegments } from 'expo-router';
import { MenuProvider } from '../components/layout/MenuContext';
import { Sidebar } from '../components/layout/Sidebar';

function AppShell() {
  const segments = useSegments();
  const isLoginScreen = segments[0] === '(auth)' && segments[1] === 'login';
  const SafeSidebar = typeof Sidebar === 'function' ? Sidebar : null;

  return (
    <>
      {!isLoginScreen && SafeSidebar ? <SafeSidebar /> : null}
      <Slot />
    </>
  );
}

export default function RootLayout() {
  const SafeProvider = typeof MenuProvider === 'function' ? MenuProvider : null;

  if (!SafeProvider) {
    return <AppShell />;
  }

  return (
    <SafeProvider>
      <AppShell />
    </SafeProvider>
  );
}
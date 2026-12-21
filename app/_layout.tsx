import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Slot, useSegments } from 'expo-router';
import { MenuProvider } from '../components/layout/MenuContext';
import { Sidebar } from '../components/layout/Sidebar';

function AppShell() {
  const segments = useSegments();
  const isLoginScreen = segments[0] === '(auth)' && segments[1] === 'login';
  const SafeSidebar = typeof Sidebar === 'function' ? Sidebar : null;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason as { message?: string; code?: string } | string | undefined;
      const msg = String(
        typeof reason === 'string' ? reason : reason?.message || reason?.code || ''
      ).toLowerCase();

      if (msg.includes('ionicons') || msg.includes('err_download') || msg.includes('timed out')) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', onUnhandledRejection);
  }, []);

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
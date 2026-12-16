export const Theme = {
  colors: {
    primary: '#2563EB',        // Action Blue ("Book Now" / Active Tab Blue)
    primaryLight: '#EFF6FF',   // Soft Blue Tint
    secondary: '#1E293B',      // Deep Slate Navy ("Add +" & Brand Dark)
    darkText: '#0F172A',       // High-Contrast Charcoal Headings
    accent: '#10B981',         // Emerald Status Accent
    accentLight: '#ECFDF5',
    background: '#F8FAFC',     // Clean Off-White Canvas
    surface: '#F1F5F9',        // Segment Switcher & Input Track
    card: '#FFFFFF',           // Crisp White Cards
    text: '#0F172A',
    textMuted: '#64748B',
    border: '#E2E8F0',
  },
  fonts: {
    brand: { fontSize: 22, fontWeight: '800' as const, letterSpacing: -0.4, color: '#0F172A' },
    heading: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3, color: '#0F172A' },
    section: { fontSize: 16, fontWeight: '700' as const, color: '#0F172A' },
    body: { fontSize: 14, fontWeight: '500' as const, color: '#0F172A' },
    caption: { fontSize: 12, fontWeight: '500' as const, color: '#64748B' },
  },
  shadow: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
};

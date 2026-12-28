import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'ke.co.virrtech.tealedger',
  appName: 'Tea Ledger',
  webDir: 'apps/supervisor-pwa/dist',
  server: {
    // Inside Android WebView relative /api would resolve to file:// → use live Vercel URL
    url: 'https://tea.virrtechsolutions.co.ke',
    cleartext: true
  },
  android: {
    backgroundColor: '#1B5E20'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1000,
      backgroundColor: '#1B5E20'
    }
  }
};
export default config;

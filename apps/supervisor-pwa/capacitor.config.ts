import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'ke.co.virrtech.tealedger',
  appName: 'Tea Ledger',
  webDir: 'dist',
  server: {
    url: 'https://tea.virrtechsolutions.co.ke',
    cleartext: true
  },
  android: {
    backgroundColor: '#1B5E20'
  }
};
export default config;

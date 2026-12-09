import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ir.meligpt.app',
  appName: 'SepidGPT',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#141416'
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      style: 'DARK'
    }
  }
};

export default config;

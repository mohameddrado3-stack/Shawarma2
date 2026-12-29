import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.shawarma.midnight',
  appName: 'شاورما',
  webDir: 'dist',
  android: {
    allowMixedContent: false
  }
};

export default config;
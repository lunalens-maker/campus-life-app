import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.campus.lifeapp',
  appName: '校园助手',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;

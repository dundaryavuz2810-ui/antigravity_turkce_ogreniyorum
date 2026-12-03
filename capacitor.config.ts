import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.turkceogreniyorum.app',
  appName: 'Türkçe Öğreniyorum',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    Keyboard: {
      resize: 'body',
      style: 'DARK'
    },
    StatusBar: {
      backgroundColor: '#0f766e',
      style: 'LIGHT'
    }
  }
};

export default config;

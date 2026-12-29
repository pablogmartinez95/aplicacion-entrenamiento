import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pablogmartinez95.openfit',
  appName: 'OpenFit',
  webDir: 'dist/openfit/browser',
  plugins: {
    CapacitorSQLite: {
      androidIsEncryption: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_openfit',
    },
  },
};

export default config;

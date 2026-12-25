const config = {
  appId: 'com.fantoria.worldofadventure',
  appName: 'FANTORIA',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#172A45',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#172A45',
      showSpinner: false,
    },
  },
};

export default config;

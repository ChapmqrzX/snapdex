const appJson = require('./app.json');

/** @type {import('@expo/config').ExpoConfig} */
module.exports = ({config}) => ({
  ...appJson.expo,
  ...config,
  extra: {
    ...(appJson.expo.extra || {}),
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://snapdex-api.onrender.com',
    eas: {
      projectId: process.env.EAS_PROJECT_ID || undefined,
    },
  },
});

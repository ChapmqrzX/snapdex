const appJson = require('./app.json');

/** @type {import('@expo/config').ExpoConfig} */
module.exports = ({config}) => ({
  ...appJson.expo,
  ...config,
  extra: {
    ...(appJson.expo.extra || {}),
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://snapdex-api.onrender.com',
    eas: {
      ...(appJson.expo.extra?.eas || {}),
      projectId: 'a437b032-737d-487a-ab55-da42d2f5b64a',
    },
  },
});

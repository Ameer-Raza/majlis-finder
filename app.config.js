// Wraps app.json. Adds the Firebase file for push notifications only when
// google-services.json exists in the project, so builds work with or without it.
const fs = require('fs');

module.exports = ({ config }) => {
  const hasGoogleServices = fs.existsSync('./google-services.json');
  return {
    ...config,
    android: {
      ...config.android,
      ...(hasGoogleServices ? { googleServicesFile: './google-services.json' } : {}),
    },
  };
};

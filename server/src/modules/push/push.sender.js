// Wraps the web-push library. Returns null when VAPID keys are not set, so the feature simply stays off.
function createWebPushSender({ publicKey, privateKey, subject }) {
  if (!publicKey || !privateKey) return null;
  try {
    const webpush = require('web-push'); // installed with: npm install web-push
    webpush.setVapidDetails(subject, publicKey, privateKey);
    return { publicKey, send: (subscription, payload) => webpush.sendNotification(subscription, payload) };
  } catch (err) {
    console.warn('Push disabled:', err.message);
    return null;
  }
}
module.exports = { createWebPushSender };

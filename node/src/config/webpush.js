const webpush = require("web-push");
require("dotenv").config();

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject =
  process.env.VAPID_SUBJECT || "mailto:admin@nimonspedia.com";

let pushEnabled = false;

if (vapidPublicKey && vapidPrivateKey) {
  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    pushEnabled = true;
    console.log("Web Push configured successfully");
  } catch (error) {
    console.error("Failed to configure Web Push:", error.message);
    console.log("Push notifications will be disabled");
  }
} else {
  console.log("VAPID keys not configured. Push notifications disabled.");
}

module.exports = {
  webpush: pushEnabled ? webpush : null,
  vapidPublicKey: pushEnabled ? vapidPublicKey : null,
  pushEnabled,
};

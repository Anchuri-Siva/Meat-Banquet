const admin = require("../FirebaseAdmin"); // your firebaseAdmin.js path
const Admin = require("../models/Admin");

const sendPushNotification = async ({ title, body }) => {
  try {
    // Get all admin FCM tokens
    const admins = await Admin.find({ fcmToken: { $ne: "" } });

    if (!admins.length) {
      console.log("⚠️ No admin FCM tokens found");
      return;
    }

    const tokens = admins.map((a) => a.fcmToken).filter(Boolean);

    const message = {
      notification: { title, body },
      tokens, // send to all admin devices at once
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`✅ FCM sent: ${response.successCount} success, ${response.failureCount} failed`);

  } catch (err) {
    console.log("❌ FCM send error:", err.message);
  }
};

module.exports = sendPushNotification;
const admin = require("../FirebaseAdmin");
const Admin = require("../models/Admin");

const sendPushNotification = async ({ title, body, tokens }) => {
  try {
    let targetTokens = tokens

    if (!targetTokens || targetTokens.length === 0) {
      // fallback — original behavior, broadcast to all admins
      const admins = await Admin.find({ fcmToken: { $ne: "" } });
      targetTokens = admins.map((a) => a.fcmToken).filter(Boolean);
    }

    if (!targetTokens.length) {
      console.log("⚠️ No FCM tokens to send to");
      return;
    }

    const message = {
      notification: { title, body },
      tokens: targetTokens,
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`✅ FCM sent: ${response.successCount} success, ${response.failureCount} failed`);

  } catch (err) {
    console.log("❌ FCM send error:", err.message);
  }
};

module.exports = sendPushNotification;
const { sendDirectNotification } = require('./socketService');

const sendEmail = async (to, subject, body) => {
  console.log(`[SIMULATED EMAIL] To: ${to} | Subject: ${subject}`);
  console.log(`[BODY] ${body}`);
  return true;
};

const sendSMS = async (to, body) => {
  console.log(`[SIMULATED SMS] To: ${to} | Msg: ${body}`);
  return true;
};

const sendPush = async (userId, title, body) => {
  console.log(`[SIMULATED PUSH] User: ${userId} | ${title}: ${body}`);
  // Attempt to send real-time notification over socket
  sendDirectNotification(userId, {
    title,
    body,
    timestamp: new Date(),
  });
  return true;
};

module.exports = {
  sendEmail,
  sendSMS,
  sendPush,
};

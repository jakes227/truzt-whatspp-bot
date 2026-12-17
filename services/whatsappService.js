// const formatPhoneNumber = require("../utils/phoneFormatter");
// const { setState } = require("./stateService");

// let activeSocket = null;

// function setSocket(sock) {
//   activeSocket = sock;
// }

// function getSocket() {
//   return activeSocket;
// }

// async function inviteSeller(sock, phone, buyerJid, category) {
//   const jid = formatPhoneNumber(phone);

//   setState(jid, "SELLER_INVITATION", {
//     buyerJid,
//     sellerPhone: phone,
//     category,
//   });

//   try {
//     await sock.sendMessage(jid, {
//       text: `👋 Welcome to TRUZT Protect!

// A buyer wants to complete a secure escrow transaction with you.

// ━━━━━━━━━━━━━━━━━━━━

// 📩 Seller Invitation

// Would you like to accept this invitation?

// 1️⃣ Accept Invitation
// 2️⃣ Decline

// ━━━━━━━━━━━━━━━━━━━━

// Reply with 1 or 2.`,
//     });

//     return true;
//   } catch (error) {
//     console.log("Invitation Error:", error.message);
//     return false;
//   }
// }

 
// async function sendWhatsAppMessage(jid, text) {
//   try {
//     console.log("📤 sendWhatsAppMessage called for:", jid);

//     if (!activeSocket) {
//       console.log("❌ WhatsApp socket not initialized");
//       return false;
//     }

//     await activeSocket.sendMessage(jid, { text });
//     console.log("✅ WhatsApp message sent to:", jid);
//     return true;
//   } catch (error) {
//     console.log("sendWhatsAppMessage error:", error.message);
//     return false;
//   }
// }

// async function sendSellerPaymentNotification(transaction) {
//   try {
//     if (!activeSocket) {
//       console.log("No active WhatsApp socket found");
//       return false;
//     }

//     const sellerJid =
//       transaction.sellerJid ||
//       `${transaction.sellerPhone.replace(/\D/g, "")}@s.whatsapp.net`;

//     await activeSocket.sendMessage(sellerJid, {
//       text: `💰 *Escrow Payment Confirmed*

// TRUZT has verified that the buyer's payment was successful and the funds are now securely held in escrow.

//  Transaction: ${transaction.transactionId}
//  Item: ${transaction.itemDescription}
//  Amount: ₦${Number(transaction.amount).toLocaleString()}

// You may now proceed with delivery according to the agreed transaction terms.

// Your funds will only be released after the buyer confirms delivery.`,
//     });

//     return true;
//   } catch (error) {
//     console.log("sendSellerPaymentNotification error:", error.message);
//     return false;
//   }
// }

// module.exports = {
//   setSocket,
//   getSocket,
//   inviteSeller,
//   sendWhatsAppMessage,
//   sendSellerPaymentNotification,
// };








const formatPhoneNumber = require("../utils/phoneFormatter");
const { normalizeJid } = require("../utils/jid");
const { setState } = require("./stateService");

let activeSocket = null;

function setSocket(sock) {
  activeSocket = sock;
}

function getSocket() {
  return activeSocket;
}

// Baileys' sendMessage can hang indefinitely if the connection is mid-reconnect
// (common right after "Closing session" churn) - without this, a single stuck
// send silently blocks the caller for the full 10s HTTP timeout with no clear
// signal of what went wrong. Fail fast instead so callers get an honest result.
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms - WhatsApp connection may be reconnecting`)), ms)
    ),
  ]);
}

async function inviteSeller(sock, phone, buyerJid, category) {
  const jid = formatPhoneNumber(phone);

  setState(jid, "SELLER_INVITATION", {
    buyerJid,
    sellerPhone: phone,
    category,
  });

  try {
    await sock.sendMessage(jid, {
      text: `*Welcome to TRUZT Protect!*

A buyer wants to complete a secure escrow transaction with you.

━━━━━━━━━━━━━━━━━━━━

 *Seller Invitation*

Would you like to accept this invitation?

*1.* Accept Invitation
*2.* Decline

━━━━━━━━━━━━━━━━━━━━

Reply with 1 or 2.`,
    });

    return true;
  } catch (error) {
    console.log("Invitation Error:", error.message);
    return false;
  }
}

 
async function sendWhatsAppMessage(rawJid, text) {
  const jid = normalizeJid(rawJid);
  try {
    console.log("📤 sendWhatsAppMessage called for:", jid);

    if (!activeSocket) {
      console.log("❌ WhatsApp socket not initialized");
      return false;
    }

    console.log("📡 Socket exists, attempting send...");
    await withTimeout(
      activeSocket.sendMessage(jid, { text }),
      20000,
      `sendMessage to ${jid}`
    );

    console.log("WhatsApp message sent to:", jid);
    return true;
  } catch (error) {
    console.log("❌ sendWhatsAppMessage failed");
    console.log("JID:", jid);
    console.log("Reason:", error.message);
    console.log("Full error:", error);
    return false;
  }
}

async function sendSellerPaymentNotification(transaction) {
  try {
    if (!activeSocket) {
      console.log("No active WhatsApp socket found");
      return false;
    }

    const sellerJid =
      transaction.sellerJid || formatPhoneNumber(transaction.sellerPhone);

    await withTimeout(
      activeSocket.sendMessage(sellerJid, {
        text: ` *Escrow Payment Confirmed*

TRUZT has verified that the buyer's payment was successful and the funds are now securely held in escrow.

 Transaction: ${transaction.transactionId}
 Item: ${transaction.itemDescription}
 Amount: ₦${Number(transaction.amount).toLocaleString()}

You may now proceed with delivery according to the agreed transaction terms.

Your funds will only be released after the buyer confirms delivery.`,
      }),
      20000,
      "sendMessage"
    );

    return true;
  } catch (error) {
    console.log("sendSellerPaymentNotification error:", error.message);
    return false;
  }
}

module.exports = {
  setSocket,
  getSocket,
  inviteSeller,
  sendWhatsAppMessage,
  sendSellerPaymentNotification,
};




















// require("dotenv").config();

// const handleMessage = require("../handlers/messageHandler");
// const { setSocket } = require("../services/whatsappService");
// const { createInternalServer } = require("../services/internalServer"); 
// const {
//   // default: makeWASocket,
//   // useMultiFileAuthState,
//   // DisconnectReason,
//     default: makeWASocket,
//   useMultiFileAuthState,
//   DisconnectReason,
//   fetchLatestWaWebVersion,
// } = require("baileys");

// const { Boom } = require("@hapi/boom");
// const qrcode = require("qrcode-terminal");
// const { setQR } = require("../services/qrService");

// async function startBot() {
//   const { version, isLatest } = await fetchLatestWaWebVersion();
//   const { state, saveCreds } = await useMultiFileAuthState("./auth");

//   // const sock = makeWASocket({
//   //   auth: state,
//   //   printQRInTerminal: false,
//   // });

// //   const sock = makeWASocket({
// //   auth: state,
// //   browser: ["Ubuntu", "Chrome", "22.04"],
// //   printQRInTerminal: false,
// //   syncFullHistory: false,
// // });

// const sock = makeWASocket({
//   version,
//   auth: state,
//   browser: ["Ubuntu", "Chrome", "22.04"],
//   printQRInTerminal: false,
//   syncFullHistory: false,
// });

//   // IMPORTANT:
//   // Store this active socket globally so payment webhooks/controllers
//   // can use it to send buyer/seller notifications
//   setSocket(sock);

//   console.log("✅ Active WhatsApp socket registered");

//   sock.ev.on("creds.update", saveCreds);

//   sock.ev.on("connection.update", (update) => {
//     const { connection, lastDisconnect, qr } = update;

//     console.log("Connection Update:", update);

//     if (qr) {
//       console.clear(); 
//       qrcode.generate(qr, { small: true });
//       setQR(qr);
// console.log("📱 QR Updated");
//     }

//   if (connection === "open") {
//   console.log("✅ WhatsApp Connected!");

//   setSocket(sock);
//   setQR(null);   // clear old QR

//   console.log("✅ Socket refreshed after connection open");
// }

//     if (connection === "close") {
//       console.log("❌ Connection closed");

//       console.log("==== LAST DISCONNECT ====");
// console.dir(lastDisconnect, { depth: null });

// const statusCode =
//   lastDisconnect?.error instanceof Boom
//     ? lastDisconnect.error.output.statusCode
//     : undefined;

//       const shouldReconnect =
//         statusCode !== DisconnectReason.loggedOut;

//       if (shouldReconnect) {
//         console.log("🔄 Reconnecting...");
//         setTimeout(() => startBot(), 5000);
//       } else {
//         console.log("🚪 Logged out. Delete auth folder and scan again.");
//       }
//       console.log("Status Code:", statusCode);
//     }
//   });

//   sock.ev.on("messages.upsert", async ({ messages }) => {
//     try {
//       const msg = messages[0];
//       if (!msg.message) return;

//       await handleMessage(sock, msg);
//     } catch (error) {
//       console.log("messages.upsert error:", error.message);
//     }
//   });
// }

// // const { version, isLatest } = await fetchLatestWaWebVersion();

// console.log(
//   `WhatsApp Web version: ${version.join(".")}, Latest: ${isLatest}`
// );

// if (!isLatest) {
//   console.error("Could not retrieve a confirmed current WhatsApp Web version.");
//   setTimeout(() => startBot(), 10000);
//   return;
// }

// startBot();
// createInternalServer(); 







require("dotenv").config();

const handleMessage = require("../handlers/messageHandler");
const { setSocket } = require("../services/whatsappService");
const { createInternalServer } = require("../services/internalServer");

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestWaWebVersion,
} = require("baileys");

const { Boom } = require("@hapi/boom");
const qrcode = require("qrcode-terminal");
const { setQR } = require("../services/qrService");

async function startBot() {
  try {
    const { version, isLatest } = await fetchLatestWaWebVersion();

    console.log(
      `WhatsApp Web version: ${version.join(".")}, Latest: ${isLatest}`
    );

    if (!isLatest) {
      console.error("Could not retrieve a confirmed current WhatsApp Web version.");
      setTimeout(() => startBot(), 10000);
      return;
    }

    const { state, saveCreds } = await useMultiFileAuthState("./auth");

    const sock = makeWASocket({
      version,
      auth: state,
      browser: ["Ubuntu", "Chrome", "22.04"],
      printQRInTerminal: false,
      syncFullHistory: false,
    });
    const phoneNumber = "14699182834";

setTimeout(async () => {
  try {
    if (!state.creds.registered) {
      const code = await sock.requestPairingCode(phoneNumber);

      console.log("\n================================");
      console.log("TRUZT WHATSAPP PAIRING CODE:", code);
      console.log("================================\n");
    }
  } catch (error) {
    console.error("Pairing code error:", error.message);
  }
}, 5000); 
    setSocket(sock);

    console.log("✅ Active WhatsApp socket registered");

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      console.log("Connection Update:", update);

      if (qr) {
        console.clear();
        qrcode.generate(qr, { small: true });
        setQR(qr);
        console.log("📱 QR Updated");
      }

      if (connection === "open") {
        console.log("✅ WhatsApp Connected!");

        setSocket(sock);
        setQR(null);

        console.log("✅ Socket refreshed after connection open");
      }

      if (connection === "close") {
        console.log("❌ Connection closed");

        console.log("==== LAST DISCONNECT ====");
        console.dir(lastDisconnect, { depth: null });

        const statusCode =
          lastDisconnect?.error instanceof Boom
            ? lastDisconnect.error.output.statusCode
            : undefined;

        const shouldReconnect =
          statusCode !== DisconnectReason.loggedOut;

        if (shouldReconnect) {
          console.log("🔄 Reconnecting...");
          setTimeout(() => startBot(), 5000);
        } else {
          console.log("🚪 Logged out. Delete auth folder and scan again.");
        }

        console.log("Status Code:", statusCode);
      }
    });

    sock.ev.on("messages.upsert", async ({ messages }) => {
      try {
        const msg = messages[0];
        if (!msg || !msg.message) return;

        await handleMessage(sock, msg);
      } catch (error) {
        console.log("messages.upsert error:", error.message);
      }
    });

  } catch (error) {
    console.error("❌ Failed to start WhatsApp bot:", error);
    setTimeout(() => startBot(), 10000);
  }
}

startBot();
createInternalServer();

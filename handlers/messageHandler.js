const { getState, setState, clearState } = require("../services/stateService");
const { normalizeJid } = require("../utils/jid");
const { handleAdminCommand } = require("../utils/adminCommands");
const { WELCOME_TEXT, isResetKeyword } = require("../utils/resetKeywords");

const buyerHandler = require("./buyerHandler");
const sellerHandler = require("./sellerHandler");

module.exports = async function handleMessage(sock, msg) {
  if (!msg.message) return;
  if (msg.key.remoteJid === "status@broadcast") return;
  if (msg.key.fromMe) return;

  const from = normalizeJid(msg.key.remoteJid);
  const fromAlt = normalizeJid(msg.key.remoteJidAlt);

  console.log("\n==============================");
  console.log("Incoming Message");
  console.log("==============================");
  console.log("Remote JID:", from);
  console.log("Remote JID Alt:", fromAlt);
  console.log("Participant:", msg.key.participant);
  console.log("Push Name:", msg.pushName);

  const text =
    msg.message.conversation ||
    msg.message.extendedTextMessage?.text ||
    "";

  console.log("Text:", text);

  // Admin commands (!restart / !reset) work from any state, for any admin
  // number in ADMIN_JIDS, and skip normal buyer/seller routing entirely.
  if (await handleAdminCommand(sock, from, text)) {
    return;
  }

  // Self-service reset for regular users: typing "menu", "restart", "hi",
  // etc. at ANY point - mid buyer flow, mid seller registration, stuck
  // waiting for a delivery date, doesn't matter - clears their state and
  // drops them back at the main menu. This means a stuck user never has to
  // message the developer to get un-stuck; they just type "menu".
  if (isResetKeyword(text)) {
    clearState(from);
    return await sock.sendMessage(from, { text: WELCOME_TEXT });
  }

  // Try primary state
  let currentState = getState(from);

  // If not found, try alternate JID
  if (!currentState && fromAlt) {
    const altState = getState(fromAlt);

    if (altState) {
      currentState = altState;

      // move state to current jid
      setState(from, altState.state, altState.data);
      clearState(fromAlt);

      console.log(`State moved from ${fromAlt} -> ${from}`);
    }
  }

  console.log("Current State:", currentState);

  // Seller flow
  if (currentState?.state?.startsWith("SELLER")) {
    console.log("➡️ Routing to sellerHandler");
    return await sellerHandler(sock, from, text);
  }

  // Buyer flow
  console.log("➡️ Routing to buyerHandler");
  return await buyerHandler(sock, from, text);
};
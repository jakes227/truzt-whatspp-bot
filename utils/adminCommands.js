const { normalizeJid } = require("./jid");
const { clearAllStates } = require("../services/stateService");

const ADMIN_JIDS = (process.env.ADMIN_JIDS || "")
  .split(",")
  .map((n) => n.trim())
  .filter(Boolean)
  .map((n) => normalizeJid(`${n}@s.whatsapp.net`));

function isAdmin(jid) {
  return ADMIN_JIDS.includes(normalizeJid(jid));
}

// Returns true if the message was an admin command and has been fully
// handled (caller should stop processing and not route to buyer/seller
// handlers). Returns false for anything else, including non-admin senders.
async function handleAdminCommand(sock, from, text) {
  if (!isAdmin(from)) return false;

  const command = text.trim().toLowerCase();

  if (command === "!reset") {
    clearAllStates();
    await sock.sendMessage(from, {
      text: "✅ All active conversation states cleared. Everyone's back at square one, but the bot process (and your WhatsApp connection) stayed up - no reconnect needed.",
    });
    return true;
  }

  if (command === "!restart") {
    await sock.sendMessage(from, {
      text: "🔄 Restarting the bot now... it'll reconnect automatically in a few seconds (no QR scan needed).",
    });

    // Give the message a moment to actually send before we exit.
    setTimeout(() => process.exit(0), 1000);
    return true;
  }

  return false;
}

module.exports = { handleAdminCommand, isAdmin };

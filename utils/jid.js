// WhatsApp/Baileys sometimes attaches a ":deviceId" suffix to a JID
// (e.g. "14699182834:5@s.whatsapp.net") and sometimes doesn't, even for the
// exact same underlying chat, depending on which device/session the message
// is routed through. Our conversation state is stored in a plain in-memory
// Map keyed by the JID string (see stateService.js), so "14699182834:5@..."
// and "14699182834@..." are treated as two completely different users even
// though they're the same person - this was silently breaking multi-step
// flows (e.g. a seller's state getting "lost" between the payment
// notification and their next reply). Always normalize before using a JID as
// a state-store key (or before sending, since WhatsApp resolves the bare JID
// to all of that contact's devices anyway).
function normalizeJid(jid) {
  if (!jid) return jid;
  return String(jid).replace(/:\d+(?=@)/, "");
}

module.exports = { normalizeJid };

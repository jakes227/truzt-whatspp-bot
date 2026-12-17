const express = require("express");
const { sendWhatsAppMessage } = require("./whatsappService");
const { setState, clearState } = require("./stateService");
const { normalizeJid } = require("../utils/jid");
const QRCode = require("qrcode");
const { getQR } = require("./qrService");

function createInternalServer() {
  const app = express();
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      status: "ok",
      service: "truzt-whatsapp-bot",
      whatsappConnected: !getQR(),
    });
  });

  app.use((req, res, next) => {
    console.log(`🌉 Internal bridge hit: ${req.method} ${req.url}`);
    console.log("Body:", req.body);

    const expectedKey = process.env.INTERNAL_API_KEY;
    if (expectedKey) {
      const providedKey = req.headers["x-internal-api-key"];
      if (providedKey !== expectedKey) {
        console.log("❌ Invalid INTERNAL_API_KEY");
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }
    }

    next();
  });

  app.post("/internal/send", async (req, res) => {
    try {
      const { jid: rawJid, message } = req.body;
      const jid = normalizeJid(rawJid);

      if (!jid || !message) {
        return res.status(400).json({
          success: false,
          message: "jid and message are required",
        });
      }

      console.log("📤 Sending WhatsApp message to:", jid);
const sent = await sendWhatsAppMessage(jid, message);
console.log("📤 sendWhatsAppMessage result:", {
  jid,
  sent,
  hasMessage: !!message,
});


return res.status(sent ? 200 : 503).json({
  success: sent,
  jid,
});
    } catch (error) {
      console.log("❌ /internal/send error:", error.message);
      return res.status(500).json({ success: false, message: error.message });
    }
  });

  app.post("/internal/state", (req, res) => {
    try {
      const { jid, state, data } = req.body;

      if (!jid || !state) {
        return res.status(400).json({
          success: false,
          message: "jid and state are required",
        });
      }

      console.log("🧠 Setting bot state:", { jid, state, data });

      setState(jid, state, data || {});

      return res.status(200).json({ success: true });
    } catch (error) {
      console.log("❌ /internal/state error:", error.message);
      return res.status(500).json({ success: false, message: error.message });
    }
  });

  app.post("/internal/state/clear", (req, res) => {
    try {
      const { jid } = req.body;

      if (!jid) {
        return res.status(400).json({
          success: false,
          message: "jid is required",
        });
      }

      console.log("🧹 Clearing bot state for:", jid);

      clearState(jid);

      return res.status(200).json({ success: true });
    } catch (error) {
      console.log("❌ /internal/state/clear error:", error.message);
      return res.status(500).json({ success: false, message: error.message });
    }
  });

  const port = process.env.INTERNAL_PORT || 4000;

  app.get("/qr", async (req, res) => {
  const qr = getQR();

  if (!qr) {
    return res.send("<h2>No QR available.</h2>");
  }

  const image = await QRCode.toDataURL(qr);

  res.send(`
    <html>
      <body style="text-align:center;font-family:Arial;padding-top:40px">
        <h2>Scan WhatsApp QR</h2>
        <img src="${image}" />
      </body>
    </html>
  `);
});
  app.listen(port, () => {
    console.log(`✅ Internal bridge API listening on port ${port}`);
  });
}

module.exports = { createInternalServer };

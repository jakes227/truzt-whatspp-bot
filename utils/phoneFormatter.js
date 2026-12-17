// Country-agnostic phone -> WhatsApp JID conversion.
//
// We used to hardcode Nigeria's "234" country code, which broke for any
// seller/buyer outside Nigeria. libphonenumber-js parses and validates
// numbers for EVERY country, as long as the number includes a "+" and its
// country code (e.g. +234..., +254..., +44..., +1...). Local-format numbers
// without a country code ("08061748376") are ambiguous once you support more
// than one country, so we no longer guess - we require the "+" prefix and
// tell the user to re-enter it if missing/invalid.
const { parsePhoneNumberFromString } = require("libphonenumber-js");

// Returns { valid: true, jid, e164 } or { valid: false, reason }
function parsePhone(input) {
  const raw = String(input || "").trim();

  const phoneNumber = parsePhoneNumberFromString(raw);

  if (!phoneNumber || !phoneNumber.isValid()) {
    return {
      valid: false,
      reason: raw.startsWith("+")
        ? "That doesn't look like a valid phone number. Please double check the digits."
        : "Please include your country code with a leading +, e.g. +234 806 174 8376 (Nigeria), +254 712 345678 (Kenya), +44 7911 123456 (UK), +1 415 555 0132 (US).",
    };
  }

  const e164 = phoneNumber.number; // e.g. "+2348061748376"
  const digits = e164.replace("+", "");

  return {
    valid: true,
    e164,
    jid: `${digits}@s.whatsapp.net`,
  };
}

// Back-compat helper: old callers just want the JID string. Throws if the
// number can't be parsed - callers should prefer parsePhone() so they can
// show the user a helpful re-prompt instead of crashing.
function formatPhoneNumber(phone) {
  const result = parsePhone(phone);
  if (!result.valid) {
    throw new Error(result.reason);
  }
  return result.jid;
}

module.exports = formatPhoneNumber;
module.exports.parsePhone = parsePhone;
module.exports.formatPhoneNumber = formatPhoneNumber;

const WELCOME_TEXT = `👋 *Welcome to TRUZT Protect!*

Secure escrow for buyers and sellers.

💡 At any time, type *menu*, *reset*, *cancel*, or *hi* to return to the main menu.

*Reply with:*

*1*. Buy Safely
*2*. Sell Safely
*3*. My Transactions
*4*. Help`;

// Anyone can type one of these, from any point in any flow (buyer or
// seller), to snap straight back to the main menu - no need to reach out to
// support/the developer just because they got stuck or picked the wrong
// option. Exact match only (the whole message, trimmed), so it can't
// accidentally fire mid-way through something like an item description.
const RESET_KEYWORDS = new Set([
  "menu",
  "restart",
  "reset",
  "cancel",
  "start over",
  "hi",
  "hello",
  "hey",
]);

function isResetKeyword(text) {
  return RESET_KEYWORDS.has(String(text || "").trim().toLowerCase());
}

module.exports = { WELCOME_TEXT, isResetKeyword };

// Mirrors truzt-backend/src/utils/fees.js so the bot can preview the buyer's
// total (item cost + 1.5% buyer fee) *before* the transaction has been
// created server-side. The backend recalculates and stores the real numbers
// at creation time, so this is display-only.

const BUYER_FEE_RATE = 0.015;

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}

function previewBuyerTotal(amount) {
  const baseAmount = Number(amount);
  const buyerFee = round2(baseAmount * BUYER_FEE_RATE);
  const buyerTotal = round2(baseAmount + buyerFee);
  return { buyerFee, buyerTotal };
}

module.exports = { previewBuyerTotal };

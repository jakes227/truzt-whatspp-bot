const Transaction = require("../models/Transaction");
const { sendWhatsAppMessage } = require("./whatsappService");

async function releaseFunds(transactionId) {
  const transaction = await Transaction.findOne({ transactionId });

  if (!transaction) {
    return { success: false, message: "Transaction not found" };
  }

  if (transaction.paymentStatus !== "paid") {
    return { success: false, message: "Payment has not been confirmed" };
  }

  if (transaction.status === "completed") {
    return { success: false, message: "Funds already released" };
  }

  transaction.status = "completed";
  transaction.releasedAt = new Date();
  await transaction.save();

  if (transaction.sellerJid) {
    await sendWhatsAppMessage(
      transaction.sellerJid,
      `🎉 Your escrow funds have been released.

Transaction: ${transaction.transactionId}
Amount: ₦${transaction.amount.toLocaleString()}

TRUZT has marked this transaction as completed.`
    );
  }

  if (transaction.buyerJid) {
    await sendWhatsAppMessage(
      transaction.buyerJid,
      `✅ Transaction completed successfully.

Transaction: ${transaction.transactionId}
The seller's funds have now been released.`
    );
  }

  return { success: true, transaction };
}

module.exports = { releaseFunds };
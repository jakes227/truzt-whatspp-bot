const formatPhoneNumber = require("../utils/phoneFormatter"); 
// const { createTransaction, initializePayment } = require("../services/apiService");

const {
  createTransaction,
  initializePayment,
  verifyPayment,
  releasePaymentToSeller,
  getSellerByPhone,
} = require("../services/apiService");

const { setState, getState, clearState } = require("../services/stateService");
const { inviteSeller } = require("../services/whatsappService");
const { previewBuyerTotal } = require("../utils/fees");
const { WELCOME_TEXT } = require("../utils/resetKeywords");

function buildConfirmScreenText({ category, sellerPhone, itemDescription, amount }) {
  const { buyerFee, buyerTotal } = previewBuyerTotal(amount);

  return `*Confirm Transaction Details*

Category: ${category}
Seller Phone: ${sellerPhone}
Item: ${itemDescription}

Receipt
Cost: ₦${Number(amount).toLocaleString()}
TruZt fee: ₦${buyerFee.toLocaleString()}
Total: ₦${buyerTotal.toLocaleString()}

*Reply with*:

*1*. Confirm and Create Transaction
*2*. Edit Seller Number
*3*. Edit Item Description
*4*. Edit Amount
*5*. Cancel`;
}

// Buyers naturally type things like "Gotten goods", "received it", "yes",
// "got it" instead of a strict "1" - recognize the common ways people
// actually confirm something in normal conversation.
function isAffirmativeReply(text) {
  const normalized = String(text || "").trim().toLowerCase();

  if (normalized === "1") return true;

  const affirmativePhrases = [
    "gotten",
    "gotten goods",
    "gotten the goods",
    "received",
    "item received",
    "i have received",
    "i've received",
    "i received it",
    "got it",
    "got the item",
    "received it",
    "delivered",
    "yes",
    "yes i have",
    "done",
    "confirmed",
    "confirm",
  ];

  return affirmativePhrases.some(
    (phrase) => normalized === phrase || normalized.includes(phrase)
  );
}

// Lets a buyer explicitly say "not yet" when the seller pings them to check
// delivery status, so we can tell the seller "still waiting" instead of
// just... nothing happening.
function isStillWaitingReply(text) {
  const normalized = String(text || "").trim().toLowerCase();

  if (normalized === "2") return true;

  const stillWaitingPhrases = [
    "not yet",
    "still waiting",
    "still awaiting",
    "not received",
    "haven't received",
    "havent received",
    "no",
    "waiting",
    "not here yet",
  ];

  return stillWaitingPhrases.some(
    (phrase) => normalized === phrase || normalized.includes(phrase)
  );
}

async function menuHandler(sock, from, text) {
  text = text.trim();
  const currentState = getState(from);

  console.log("Current State:", currentState);




  const BACK_MAP = {
  WAITING_FOR_SELLER_PHONE: {
    state: "BUY_CATEGORY",
    prompt: () => `What category are you buying?

*1*. Gadgets
*2*. Property
*3*. Fashion
*4*. Services
*5*. Other`,
  },
  WAITING_FOR_ITEM_DESCRIPTION: {
    state: "WAITING_FOR_SELLER_PHONE",
    prompt: () => `Please re-enter the seller's WhatsApp phone number.`,
  },
  WAITING_FOR_AMOUNT: {
    state: "WAITING_FOR_ITEM_DESCRIPTION",
    prompt: () => `Please describe the item you want to buy.`,
  },
};

if (currentState && (text === "0" || text.toLowerCase() === "back")) {
  const backStep = BACK_MAP[currentState.state];
  if (backStep) {
    setState(from, backStep.state, currentState.data);
    return await sock.sendMessage(from, { text: backStep.prompt() });
  }
}

  // ===============================
  // BUY CATEGORY
  // ===============================
  if (currentState?.state === "BUY_CATEGORY") {
    const categories = {
      1: "Gadgets",
      2: "Property",
      3: "Fashion",
      4: "Services",
      5: "Other",
    };

    if (!categories[text]) {
      return await sock.sendMessage(from, {
        text: "❌ Please choose a valid option (1 - 5).",
      });
    }

    setState(from, "WAITING_FOR_SELLER_PHONE", {
      category: categories[text],
    });

  return await sock.sendMessage(from, {
  text: `You selected: ${categories[text]} 

 *Please enter the seller's WhatsApp phone number, including their country code with a leading +*
 (e.g. +234 806 174 8376, +254 712 345678, +44 7911 123456)
_(Reply 0 to go back)_`,
});
  }

  // ===============================
  // WAITING FOR SELLER PHONE
  // ===============================
if (currentState?.state === "WAITING_FOR_SELLER_PHONE") {
  const { category, itemDescription, amount, editingFrom } = currentState.data;
  const sellerPhone = text.trim();

  const { parsePhone } = require("../utils/phoneFormatter");
  const parsedSellerPhone = parsePhone(sellerPhone);

  if (!parsedSellerPhone.valid) {
    return await sock.sendMessage(from, {
      text: `❌ ${parsedSellerPhone.reason}`,
    });
  }

  await sock.sendMessage(from, {
    text: `Searching seller...
 
 Seller Phone: ${parsedSellerPhone.e164}`,
  });

  const sellerLookup = await getSellerByPhone(parsedSellerPhone.e164);

  if (!sellerLookup || !sellerLookup.success || !sellerLookup.seller) {
    setState(from, "WAITING_FOR_INVITATION_CONFIRMATION", {
      sellerPhone: parsedSellerPhone.e164,
      category,
      itemDescription,
      amount,
      editingFrom,
    });

    return await sock.sendMessage(from, {
      text: `*Seller not found.*  

*Would you like to invite them?*

*1*. Yes
*2*. No`,
    });
  }

  const seller = sellerLookup.seller;

  if (seller.verificationStatus !== "verified") {
    return await sock.sendMessage(from, {
      text: `*Seller found, but they have not yet been approved by TRUZT to receive payments*

*Please try again later once their verification is complete.*`,
    });
  }

  // If we came here from the confirm screen (editing seller number),
  // and we already have item + amount, skip straight back to confirm.
  if (editingFrom === "BUYER_CONFIRM_TRANSACTION" && itemDescription && amount) {
    setState(from, "BUYER_CONFIRM_TRANSACTION", {
      sellerPhone,
      sellerJid: seller.jid,
      category,
      itemDescription,
      amount,
    });

    return await sock.sendMessage(from, {
      text: buildConfirmScreenText({ category, sellerPhone, itemDescription, amount }),
    });
  }

  // Normal flow — first time through
  setState(from, "WAITING_FOR_ITEM_DESCRIPTION", {
    sellerPhone,
    category,
    sellerJid: seller.jid,
  });

return await sock.sendMessage(from, {
  text: `*Verified seller found!*

Seller: ${seller.fullName}
Business: ${seller.businessName || "N/A"}

Please describe the item you want to buy.
_(Reply 0 to go back)_`,
});
}
  // ===============================
  // WAITING FOR INVITATION CONFIRMATION
  // ===============================
// ===============================
// WAITING FOR INVITATION CONFIRMATION
// ===============================
if (currentState?.state === "WAITING_FOR_INVITATION_CONFIRMATION") {
  if (text === "1" || text.toLowerCase() === "yes") {
    const { sellerPhone, category, itemDescription, amount, editingFrom } = currentState.data;

    const invited = await inviteSeller(sock, sellerPhone, from, category);

    if (!invited) {
      return await sock.sendMessage(from, {
        text: `❌ Failed to send invitation.

*Please verify the seller's WhatsApp number and try again.*`,
      });
    }

    setState(from, "WAITING_FOR_ITEM_DESCRIPTION", {
      sellerPhone,
      category,
      itemDescription,
      amount,
      editingFrom,
    });

    return await sock.sendMessage(from, {
      text: `*Seller invitation has be sent.*
*Transaction is secured on Trust kindly describe the product and proceed*`,
    });
  }

  if (text === "2" || text.toLowerCase() === "no") {
    clearState(from);

    return await sock.sendMessage(from, {
      text: "Escrow setup cancelled.",
    });
  }

  return await sock.sendMessage(from, {
    text: "*Please reply with:*\n\n*1*. Yes\n*2*. No",
  });
}

  // ===============================
  // WAITING FOR ITEM DESCRIPTION
  // ===============================
if (currentState?.state === "WAITING_FOR_ITEM_DESCRIPTION") {

   if (!text || !text.trim()) {
    return await sock.sendMessage(from, {
      text: "Please describe the item you want to buy (can't be empty).",
    });
  }
  const { sellerPhone, category, sellerJid, amount, editingFrom } = currentState.data;

  if (editingFrom === "BUYER_CONFIRM_TRANSACTION" && amount) {
    setState(from, "BUYER_CONFIRM_TRANSACTION", {
      sellerPhone,
      sellerJid,
      category,
      itemDescription: text,
      amount,
    });

    return await sock.sendMessage(from, {
      text: buildConfirmScreenText({ category, sellerPhone, itemDescription: text, amount }),
    });
  }

  setState(from, "WAITING_FOR_AMOUNT", {
    sellerPhone,
    sellerJid,
    category,
    itemDescription: text,
  });

 return await sock.sendMessage(from, {
  text: `Item:
${text}

*Now enter the agreed amount in Naira*.

Example:
9000
_(Reply 0 to go back)_`,
});
}
  // ===============================
// WAITING FOR AMOUNT
// ===============================
if (currentState?.state === "WAITING_FOR_AMOUNT") {
  const amount = Number(text);

  if (isNaN(amount) || amount <= 0) {
    return await sock.sendMessage(from, {
      text: "❌ Please enter a valid amount in numbers only.\n\nExample:\n9000",
    });
  }

  const { sellerPhone, category, itemDescription, sellerJid } = currentState.data;

  setState(from, "BUYER_CONFIRM_TRANSACTION", {
    sellerPhone,
    sellerJid: sellerJid || formatPhoneNumber(sellerPhone),
    category,
    itemDescription,
    amount,
  });

  return await sock.sendMessage(from, {
    text: buildConfirmScreenText({ category, sellerPhone, itemDescription, amount }),
  });
}


if (currentState?.state === "BUYER_CONFIRM_TRANSACTION") {
  const data = currentState.data;

  // 1 = create the transaction for real
  if (text === "1") {
    const buyerPhone = from.split("@")[0];

    const transaction = await createTransaction({
      buyerPhone,
      sellerPhone: data.sellerPhone,
      buyerJid: from,
      sellerJid: data.sellerJid,
      itemDescription: data.itemDescription,
      amount: data.amount,
    });

    if (!transaction?.transaction?.transactionId) {
      return await sock.sendMessage(from, {
        text: "❌ Unable to create transaction right now. Please try again.",
      });
    }

    const transactionId = transaction.transaction.transactionId;
    const buyerFee = transaction.transaction.buyerFee || 0;
    const buyerTotal = transaction.transaction.buyerTotal || data.amount;

    setState(from, "WAITING_PAYMENT", {
      transactionId,
      sellerJid: data.sellerJid,
      sellerPhone: data.sellerPhone,
      category: data.category,
      amount: data.amount,
      buyerFee,
      buyerTotal,
      itemDescription: data.itemDescription,
    });

    return await sock.sendMessage(from, {
      text: `Escrow Created Successfully!

Reference:
${transactionId}

━━━━━━━━━━━━━━

*Item*:
${data.itemDescription}

Receipt
Cost: ₦${Number(data.amount).toLocaleString()}
TruZt fee: ₦${Number(buyerFee).toLocaleString()}
Total: ₦${Number(buyerTotal).toLocaleString()}

━━━━━━━━━━━━━━

Your escrow has been created successfully.

The next step is payment.

*Reply with*:

*1* Pay Now`,
    });
  }

  // 2 = edit seller number
// case "2" — edit seller number
if (text === "2") {
  setState(from, "WAITING_FOR_SELLER_PHONE", {
    category: data.category,
    itemDescription: data.itemDescription,
    amount: data.amount,
    editingFrom: "BUYER_CONFIRM_TRANSACTION",
  });

  return await sock.sendMessage(from, {
    text: `Enter the correct seller WhatsApp phone number.`,
  });
}

// case "3" — edit item description
if (text === "3") {
  setState(from, "WAITING_FOR_ITEM_DESCRIPTION", {
    sellerPhone: data.sellerPhone,
    sellerJid: data.sellerJid,
    category: data.category,
    amount: data.amount,
    editingFrom: "BUYER_CONFIRM_TRANSACTION",
  });

  return await sock.sendMessage(from, {
    text: `Enter the correct item description.`,
  });
}

  // 3 = edit item description
  if (text === "3") {
    setState(from, "WAITING_FOR_ITEM_DESCRIPTION", {
      sellerPhone: data.sellerPhone,
      sellerJid: data.sellerJid,
      category: data.category,
    });

    return await sock.sendMessage(from, {
      text: `Enter the correct item description.`,
    });
  }

  // 4 = edit amount
  if (text === "4") {
    setState(from, "WAITING_FOR_AMOUNT", {
      sellerPhone: data.sellerPhone,
      sellerJid: data.sellerJid,
      category: data.category,
      itemDescription: data.itemDescription,
    });

    return await sock.sendMessage(from, {
      text: `Enter the correct amount in Naira.\n\nExample:\n9000`,
    });
  }

  // 5 = cancel
  if (text === "5") {
    clearState(from);

    return await sock.sendMessage(from, {
      text: `❌ Transaction cancelled.

*Reply with*:
*1*. Buy Safely
*2*. Sell Safely
*3*. My Transactions
*4*. Help`,
    });
  }

  return await sock.sendMessage(from, {
    text: `Reply with:

*1*. Confirm and Create Transaction
*2*. Edit Seller Number
*3*. Edit Item Description
*4*. Edit Amount
*5*. Cancel`,
  });
}

  // ===============================
  // WAITING PAYMENT
  // ===============================
if (currentState?.state === "WAITING_PAYMENT") {
  if (text !== "1") {
    return await sock.sendMessage(from, {
      text: "Reply with:\n\n*1*. Pay Now",
    });
  }

  const {
    transactionId,
    sellerJid,
    sellerPhone,
    amount,
    buyerFee,
    buyerTotal,
    itemDescription,
  } = currentState.data;

  const buyerPhone = from.split("@")[0];
  const buyerEmail = `${buyerPhone}@truztpay.com`;

  const payment = await initializePayment({
    email: buyerEmail,
    amount,
    transactionId,
    buyerPhone,
    sellerPhone,
    itemDescription,
  });

  if (!payment?.success || !payment?.data?.authorization_url) {
    if (payment?.reason === "seller_pending_verification" || payment?.reason === "seller_not_registered") {
      return await sock.sendMessage(from, {
        text: `*This seller is still being reviewed by TRUZT before they can receive payments.*

*We'll let you know as soon as they're approved - feel free to check back in a bit by replying *1* again.*`,
      });
    }

    if (payment?.reason === "seller_rejected") {
      return await sock.sendMessage(from, {
        text: `❌ Unfortunately this seller's TRUZT registration was not approved, so we can't process payment for this transaction.

*You're welcome to start a new transaction with a different seller.*`,
      });
    }

    return await sock.sendMessage(from, {
      text: `❌ Unable to initialize payment right now.

Please try again later.`,
    });
  }

  const paymentUrl = payment.data.authorization_url;

  setState(from, "PAYMENT_PENDING", {
    transactionId,
    sellerJid,
    sellerPhone,
    amount,
    buyerFee,
    buyerTotal,
    itemDescription,
    paymentUrl,
  });

  return await sock.sendMessage(from, {
    text: `Complete your payment securely with Paystack

Reference:
${transactionId}

Item:
${itemDescription}

Receipt
Cost: ₦${Number(amount).toLocaleString()}
TruZt fee: ₦${Number(buyerFee || 0).toLocaleString()}
Total: ₦${Number(buyerTotal || amount).toLocaleString()}

━━━━━━━━━━━━━━

Pay here:
${paymentUrl}

*After making payment, come back here and reply with:*

*1*. I have paid
*2*. Resend payment link`,
  });
}

// ===============================
// PAYMENT PENDING
// ===============================
if (currentState?.state === "PAYMENT_PENDING") {
  const {
    transactionId,
    sellerJid,
    sellerPhone,
    itemDescription,
    amount,
    buyerFee,
    buyerTotal,
    paymentUrl,
  } = currentState.data;

  // resend payment link
  if (text === "2") {
    return await sock.sendMessage(from, {
      text: `Here is your payment link again:

${paymentUrl}

*After payment, reply with*:

*1*. I have paid`,
    });
  }

  // only "1" should trigger verification
  if (text !== "1") {
    return await sock.sendMessage(from, {
      text: `After payment, reply with:

*1*. I have paid
*2*. Resend payment link`,
    });
  }

  // Buyer says "I have paid" -> verify with backend
  const result = await verifyPayment(transactionId);

  if (!result) {
    return await sock.sendMessage(from, {
      text: `Hold TruZt is processing your reciept, confirm in 2 mins and reply again. 

*1*. I have paid`,
    });
  }

  if (!result.success) {
    return await sock.sendMessage(from, {
      text: `*Payment has not been confirmed yet.*

*If you have already paid, wait a little and try again by replying*:

*1*. I have paid`,
    });
  }

  // Payment has been verified by TRUZT backend
  setState(from, "WAITING_DELIVERY", {
    transactionId,
    sellerJid,
    sellerPhone,
    itemDescription,
    amount,
    buyerFee,
    buyerTotal,
  });

  return await sock.sendMessage(from, {
    text: `*Payment confirmed successfully!*

Transaction: ${transactionId}

Receipt
Item: ${itemDescription}
Cost: ₦${Number(amount).toLocaleString()}
TruZt fee: ₦${Number(buyerFee || 0).toLocaleString()}
Total: ₦${Number(buyerTotal || amount).toLocaleString()}

TRUZT has successfully verified your payment and is now securely holding the funds in escrow.

The seller has been informed that the transaction is funded and may now proceed with delivery.`,
  });
}

  // ===============================
  // BUYER WAITING DELIVERY
  // ===============================
//   if (currentState?.state === "WAITING_DELIVERY") {
//     return await sock.sendMessage(from, {
//       text: `⌛ Your order is currently being processed by the seller.

// We’ll notify you when:
// 1️ Delivery is scheduled
// 2️ The item has been dispatched
// 3 It’s time to confirm delivery`,
//     });
//   }b

// ===============================
// BUYER WAITING DELIVERY / CONFIRM ITEM RECEIVED
// =============================== 
if (currentState?.state === "WAITING_DELIVERY") {
  return await sock.sendMessage(from, {
    text: `*Your order is currently being processed by the seller.*

*We’ll notify you when*:
*1*. Delivery is scheduled
*2*. The item has been dispatched
*3*. It’s time to confirm delivery`,
  });
}
if (currentState?.state === "WAITING_DELIVERY_CONFIRMATION") {
  const { sellerJid } = currentState.data;

  if (!isAffirmativeReply(text)) {
    if (isStillWaitingReply(text)) {
      if (sellerJid) {
        await sock.sendMessage(sellerJid, {
          text: `The buyer says the item has not been received yet.

Please wait for the buyer to confirm before funds can be released.`,
        });
      }

      return await sock.sendMessage(from, {
        text: `No problem - we've let the seller know you're still waiting.

Reply *1* as soon as you receive the item.`,
      });
    }

    return await sock.sendMessage(from, {
      text: `Your item has been dispatched.

*Once you receive it, reply with*:

*1*. Item Received
*2*. Still waiting for the item

(or just tell me naturally, e.g. "Gotten goods")`,
    });
  }

  const { transactionId } = currentState.data;

  const { releasePaymentToSeller } = require("../services/apiService");
  const result = await releasePaymentToSeller(transactionId);

  if (!result?.success) {
    return await sock.sendMessage(from, {
      text: `We could not release the seller's funds right now.

*Please try again later or contact support.*`,
    });
  }

  clearState(from);

  return await sock.sendMessage(from, {
    text: `Delivery confirmed successfully!

The seller's funds have now been released.

Thank you for using TRUZT Protect.`,
    });
}


  // ===============================
// BUYER CONFIRMS ITEM RECEIVED
// ===============================
// if (currentState?.state === "WAITING_DELIVERY_CONFIRMATION") {
//   if (text !== "1") {
//     return await sock.sendMessage(from, {
//       text: `Reply with:\n\n1️⃣ Item Received`,
//     });
//   }

//   const { transactionId } = currentState.data;

//   const { releasePaymentToSeller } = require("../services/apiService");
//   const result = await releasePaymentToSeller(transactionId);

//   if (!result?.success) {
//     return await sock.sendMessage(from, {
//       text: `❌ We could not release the seller's funds right now.

// Please try again later or contact support.`,
//     });
//   }

//   clearState(from);

//   return await sock.sendMessage(from, {
//     text: `Delivery confirmed successfully!

// The seller's funds have now been released.

// Thank you for using TRUZT Protect.`,
//   });
// }

  // ===============================
  // MAIN MENU
  // ===============================
  switch (text) {
    case "1":
      setState(from, "BUY_CATEGORY");

      return await sock.sendMessage(from, {
        text: `Great choice!

*What category are you buying?*

*1*. Gadgets
*2*. Property
*3*. Fashion
*4*. Services
*5*. Other`,
      });

   case "2":
  setState(from, "SELLER_FULLNAME");
  return await sock.sendMessage(from, {
    text: `Welcome to TRUZT Seller Registration!

*Please enter your full name.*`,
  });

   case "3": {
  try {
    const { getTransactionsByUser } = require("../services/apiService");

    const result = await getTransactionsByUser(from);

    if (!result?.success) {
      return await sock.sendMessage(from, {
        text: "⚠️ Could not fetch your transactions right now. Please try again later.",
      });
    }

    const transactions = result.transactions || [];

    if (!transactions.length) {
      return await sock.sendMessage(from, {
        text: `You have no transactions yet.

*To begin*:
*1*. Buy Safely
*2*. Sell Safely`,
      });
    }

    const lines = transactions.slice(0, 10).map((tx, index) => {
      return `${index + 1}. ${tx.itemDescription || "Unnamed Item"}
 ${tx.transactionId}
 ₦${Number(tx.amount || 0).toLocaleString()}
 ${tx.status}`;
    });

    return await sock.sendMessage(from, {
      text: `*Your Transactions*\n\n${lines.join("\n\n")}`,
    });
  } catch (error) {
    console.log("menuHandler case 3 error:", error.message);
    return await sock.sendMessage(from, {
      text: "⚠️ Something went wrong while fetching your transactions.",
    });
  }
}

case "4":
  return await sock.sendMessage(from, {
text: ` *TRUZT Help*

TRUZT Protect keeps buyers and sellers safe by holding payment until both sides meet the agreed terms.

*Menu Options*

*1*. *Buy Safely*
Start a protected purchase with a seller.

*2*. *Sell Safely*
Create a secure escrow transaction and receive protected payments.

*3*. *My Transactions*
View your active and completed transactions.

*Quick Tip*
If you ever get stuck or want to start over, simply type:
*menu*, *restart*, *reset*, *cancel*, or *hi*.

Need help with a payment, delivery, or dispute? Please contact TRUZT Support.`
  });

 

    default:
      clearState(from);

      return await sock.sendMessage(from, {
        text: WELCOME_TEXT,
      });
  }
}

module.exports = menuHandler;
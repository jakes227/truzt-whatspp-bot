// const { getState, setState, clearState } = require("../services/stateService");
// const { registerSeller } = require("../services/apiService");

// // Sellers naturally type "dispatched", "sent it", "shipped" instead of a
// // strict "1" - recognize common phrasing rather than forcing exact digits.
// function isAffirmativeReply(text) {
//   const normalized = String(text || "").trim().toLowerCase();

//   if (normalized === "1") return true;

//   const affirmativePhrases = [
//     "dispatched",
//     "item dispatched",
//     "sent",
//     "sent it",
//     "shipped",
//     "shipped it",
//     "delivered it",
//     "done",
//     "yes",
//     "confirmed",
//     "confirm",
//   ];

//   return affirmativePhrases.some(
//     (phrase) => normalized === phrase || normalized.includes(phrase)
//   );
// }

// // Use the shared formatter (handles local "0..." -> international "234...")
// // instead of a naive strip-non-digits, which produced invalid JIDs like
// // "08061748376@s.whatsapp.net" that WhatsApp can't resolve.
// const phoneToJid = require("../utils/phoneFormatter");

// module.exports = async function sellerHandler(sock, from, text) {
//   console.log("========== SELLER HANDLER ==========");
//   console.log("From:", from);
//   console.log("Text:", text);

//   text = text.trim();
//   const currentState = getState(from);

//   console.log("Seller State:", currentState);

//   // ===============================
//   // SELLER INVITATION
//   // ===============================
//   if (currentState?.state === "SELLER_INVITATION") {
//     const { buyerJid } = currentState.data;

//     if (text === "1") {
//       await sock.sendMessage(buyerJid, {
//         text: `Great news!

// The seller has accepted your invitation.

// Go ahead with your purchase — your transaction is secure on TruZt.`,
//       });

//       setState(from, "SELLER_FULLNAME", currentState.data);

//       return await sock.sendMessage(from, {
//         text: `✅ Invitation Accepted!

// Welcome to TRUZT Protect.

// Let's register you.

// What is your Full Name?`,
//       });
//     }

//     if (text === "2") {
//       await sock.sendMessage(buyerJid, {
//         text: `❌ Unfortunately,

// The seller declined your invitation.`,
//       });

//       clearState(from);

//       return await sock.sendMessage(from, {
//         text: "Invitation declined.",
//       });
//     }

//     return await sock.sendMessage(from, {
//       text: "Reply:\n\n1️⃣ Accept Invitation\n2️⃣ Decline",
//     });
//   }

//   // ===============================
//   // SELLER REGISTRATION
//   // ===============================
//  if (currentState?.state === "SELLER_FULLNAME") {
//   const data = currentState.data || {};

//   setState(from, "SELLER_EMAIL", {
//     ...data,
//     fullName: text,
//   });

//   return await sock.sendMessage(from, {
//     text: `Great!

// Now enter your email address.`,
//   });
// }

//   if (currentState?.state === "SELLER_EMAIL") {
//     const data = currentState.data;

//     setState(from, "SELLER_PHONE", {
//       ...data,
//       email: text,
//     });

//     return await sock.sendMessage(from, {
//       text: `Enter your phone number, including your country code with a leading +.

// Examples:
// +234 806 174 8376 (Nigeria)
// +254 712 345678 (Kenya)
// +44 7911 123456 (UK)
// +1 415 555 0132 (US)`,
//     });
//   }

//   if (currentState?.state === "SELLER_PHONE") {
//     const data = currentState.data;

//     const { parsePhone } = require("../utils/phoneFormatter");
//     const parsed = parsePhone(text);

//     if (!parsed.valid) {
//       return await sock.sendMessage(from, {
//         text: `❌ ${parsed.reason}`,
//       });
//     }

//     setState(from, "SELLER_BANK_NAME", {
//       ...data,
//       phone: parsed.e164,
//     });

//     return await sock.sendMessage(from, {
//       text: "Enter your Bank Name.",
//     });
//   }

//   if (currentState?.state === "SELLER_BANK_NAME") {
//     const data = currentState.data;

//     setState(from, "SELLER_ACCOUNT_NUMBER", {
//       ...data,
//       bankName: text,
//     });

//     return await sock.sendMessage(from, {
//       text: "Enter your Account Number.",
//     });
//   }

//   if (currentState?.state === "SELLER_ACCOUNT_NUMBER") {
//   const data = currentState.data;

//   setState(from, "SELLER_ACCOUNT_NAME", {
//     ...data,
//     accountNumber: text,
//   });

//   return await sock.sendMessage(from, {
//     text: "Enter your Account Name.",
//   });
// }


// if (currentState?.state === "SELLER_ACCOUNT_NAME") {
//   const data = currentState.data;

//   setState(from, "SELLER_BUSINESS_NAME", {
//     ...data,
//     accountName: text,
//   });

//   return await sock.sendMessage(from, {
//     text: "Enter your Business Name.",
//   });
// }

//   if (currentState?.state === "SELLER_BUSINESS_NAME") {
//     const data = currentState.data;

//     setState(from, "SELLER_BUSINESS_ADDRESS", {
//       ...data,
//       businessName: text,
//     });

//     return await sock.sendMessage(from, {
//       text: "Enter your Business Address.",
//     });
//   }

//   if (currentState?.state === "SELLER_BUSINESS_ADDRESS") {
//     const data = currentState.data;

//     setState(from, "SELLER_BUSINESS_CAC", {
//       ...data,
//       businessAddress: text,
//     });

//     return await sock.sendMessage(from, {
//       text: "Enter your Business CAC number.",
//     });
//   }

//   if (currentState?.state === "SELLER_BUSINESS_CAC") {
//     const data = currentState.data;

//     setState(from, "SELLER_BVN", {
//       ...data,
//       businessCAC: text,
//     });

//     return await sock.sendMessage(from, {
//       text: "Enter your BVN.",
//     });
//   }

//   if (currentState?.state === "SELLER_BVN") {
//     const data = currentState.data;

//     setState(from, "SELLER_NIN", {
//       ...data,
//       bvn: text,
//     });

//     return await sock.sendMessage(from, {
//       text: "🆔 Enter your NIN.",
//     });
//   }


//   if (currentState?.state === "SELLER_NIN") { 
//   const data = {
//   ...currentState.data,
//   nin: text,
//   sellerChatJid: from,
// };

//   // const sellerPhone = data.phone || data.sellerPhone;
//   // const sellerJid = phoneToJid(sellerPhone);

//   const sellerPhone = data.phone || data.sellerPhone;
//   const sellerJid = phoneToJid(sellerPhone);

// const result = await registerSeller({
//   jid: sellerJid,              // keep if you still want phone-based jid
//   sellerChatJid: from,         // VERY IMPORTANT
//   phone: sellerPhone,
//   fullName: data.fullName,
//   email: data.email,
//   bankName: data.bankName,
//   accountNumber: data.accountNumber,
//   accountName: data.accountName,
//   businessName: data.businessName,
//   businessAddress: data.businessAddress,
//   businessCAC: data.businessCAC,
//   bvn: data.bvn,
//   nin: data.nin,
// });


//   if (!result?.success) {
//     return await sock.sendMessage(from, {
//       text: `⚠️ We couldn't save your seller profile right now due to a technical issue.

// Please reply with your NIN again to retry.`,
//     });
//   }

//   setState(from, "SELLER_READY_FOR_PAYMENT", data);
  

//   return await sock.sendMessage(from, {
//     text: `✅ Registration Complete!

// Your seller profile has been saved successfully.`,
//   });
// }

//   // ===============================
//   // SELLER DELIVERY FLOW
//   // ===============================
//   if (currentState?.state === "SELLER_WAITING_DELIVERY_DATE") {
//     const data = currentState.data;

//     setState(from, "SELLER_WAITING_DELIVERY_TIME", {
//       ...data,
//       deliveryDate: text,
//     });

//     return await sock.sendMessage(from, {
//       text: `Great.

// Now enter the delivery time.

// Example:
// 2:00 PM`,
//     });
//   }

//   if (currentState?.state === "SELLER_WAITING_DELIVERY_TIME") {
//     const data = currentState.data;

//     const updatedData = {
//       ...data,
//       deliveryTime: text,
//     };

//     setState(from, "SELLER_WAITING_DISPATCH_CONFIRMATION", updatedData);

//     await sock.sendMessage(data.buyerJid, {
//       text: `Seller Delivery Scheduled

// The seller has scheduled delivery.

// Date: ${updatedData.deliveryDate}
// Time: ${updatedData.deliveryTime}

// We'll notify you again once the seller confirms dispatch.`,
//     });

//     return await sock.sendMessage(from, {
//       text: `✅ Delivery schedule saved.

// When you have dispatched the item, reply:

// 1️⃣ Item Dispatched`,
//     });
//   }

// if (currentState?.state === "SELLER_WAITING_DISPATCH_CONFIRMATION") {
//   if (!isAffirmativeReply(text)) {
//     return await sock.sendMessage(from, {
//       text: "Reply with:\n\n1️⃣ Item Dispatched\n\n(or just tell me naturally, e.g. \"dispatched\" or \"sent it\")",
//     });
//   }

//   const data = currentState.data;

//   setState(from, "SELLER_WAITING_DELIVERY_CONFIRMATION", data);

//   // move buyer to delivery confirmation state
// setState(data.buyerJid, "WAITING_DELIVERY_CONFIRMATION", {
//   transactionId: data.transactionId,
//   sellerJid: data.sellerJid || from,
//   sellerPhone: data.sellerPhone || data.phone,
// });
//   await sock.sendMessage(data.buyerJid, {
//     text: `Good news!

// The seller has confirmed the item has been dispatched.

// Once you receive the item, reply:

// 1️⃣ Item Received`,
//   });

//   return await sock.sendMessage(from, {
//     text: `✅ Dispatch confirmed.

// Waiting for buyer confirmation.`,
//   });
// }

//   if (currentState?.state === "SELLER_WAITING_DELIVERY_CONFIRMATION") {
//     return await sock.sendMessage(from, {
//       text: `⌛ Waiting for the buyer to confirm delivery.

// Once the buyer confirms receiving the item,
// TruZt will automatically release your payment.

// We'll notify you immediately.`,
//     });
//   }

//   // ===============================
//   // STUCK STATE SAFETY NET
//   // ===============================
//   // SELLER_READY_FOR_PAYMENT is set right after registration completes and is
//   // meant to be immediately overwritten by the backend when payment is
//   // confirmed (-> SELLER_WAITING_DELIVERY_DATE). If the seller is still here,
//   // the backend's setBotState call for that transition didn't land - tell
//   // them plainly instead of the generic "couldn't understand" message, which
//   // just looks like the bot ignoring valid input.
//   if (currentState?.state === "SELLER_READY_FOR_PAYMENT") {
//     return await sock.sendMessage(from, {
//       text: `⏳ We're still confirming your payment details on our end - this shouldn't take long.

// If this message persists for more than a few minutes, please contact TRUZT support with your registered phone number so we can check on it.`,
//     });
//   }

//   // ===============================
//   // FALLBACK
//   // ===============================
//   return await sock.sendMessage(from, {
//     text: `I couldn't understand your response. Please follow the current prompt.`,
//   });
// };



const { getState, setState, clearState } = require("../services/stateService");
const { registerSeller } = require("../services/apiService");

// Sellers naturally type "dispatched", "sent it", "shipped" instead of a
// strict "1" - recognize common phrasing rather than forcing exact digits.
function isAffirmativeReply(text) {
  const normalized = String(text || "").trim().toLowerCase();

  if (normalized === "1") return true;

  const affirmativePhrases = [
    "dispatched",
    "item dispatched",
    "sent",
    "sent it",
    "shipped",
    "shipped it",
    "delivered it",
    "done",
    "yes",
    "confirmed",
    "confirm",
  ];

  return affirmativePhrases.some(
    (phrase) => normalized === phrase || normalized.includes(phrase)
  );
}

// Use the shared formatter (handles local "0..." -> international "234...")
// instead of a naive strip-non-digits, which produced invalid JIDs like
// "08061748376@s.whatsapp.net" that WhatsApp can't resolve.
const phoneToJid = require("../utils/phoneFormatter");

module.exports = async function sellerHandler(sock, from, text) {
  console.log("========== SELLER HANDLER ==========");
  console.log("From:", from);
  console.log("Text:", text);

  text = text.trim();
  const currentState = getState(from);

  console.log("Seller State:", currentState);

  // ===============================
  // SELLER INVITATION
  // ===============================
  if (currentState?.state === "SELLER_INVITATION") {
    const { buyerJid } = currentState.data;

    if (text === "1") {
      await sock.sendMessage(buyerJid, {
        text: `Great news!

The seller has accepted your invitation.

Go ahead with your purchase — your transaction is secure on TruZt.`,
      });

      setState(from, "SELLER_FULLNAME", currentState.data);

      return await sock.sendMessage(from, {
        text: `*Invitation Accepted!*

Welcome to TRUZT Protect.

Let's register you.

What is your Full Name?`,
      });
    }

    if (text === "2") {
      await sock.sendMessage(buyerJid, {
        text: `❌ Unfortunately,

The seller declined your invitation.`,
      });

      clearState(from);

      return await sock.sendMessage(from, {
        text: "Invitation declined.",
      });
    }

    return await sock.sendMessage(from, {
      text: "Reply:\n\n*1*. Accept Invitation\n*2*. Decline",
    });
  }

  // ===============================
  // SELLER REGISTRATION
  // ===============================
 if (currentState?.state === "SELLER_FULLNAME") {
  const data = currentState.data || {};

  setState(from, "SELLER_EMAIL", {
    ...data,
    fullName: text,
  });

  return await sock.sendMessage(from, {
    text: `Great!

Now enter your email address.`,
  });
}

  if (currentState?.state === "SELLER_EMAIL") {
    const data = currentState.data;

    setState(from, "SELLER_PHONE", {
      ...data,
      email: text,
    });

    return await sock.sendMessage(from, {
      text: `Enter your phone number, including your country code with a leading +.

Examples:
+234 806 174 8376 (Nigeria)
+254 712 345678 (Kenya)
+44 7911 123456 (UK)
+1 415 555 0132 (US)`,
    });
  }

  if (currentState?.state === "SELLER_PHONE") {
    const data = currentState.data;

    const { parsePhone } = require("../utils/phoneFormatter");
    const parsed = parsePhone(text);

    if (!parsed.valid) {
      return await sock.sendMessage(from, {
        text: `❌ ${parsed.reason}`,
      });
    }

    setState(from, "SELLER_BANK_NAME", {
      ...data,
      phone: parsed.e164,
    });

    return await sock.sendMessage(from, {
      text: "Enter your Bank Name.",
    });
  }

  if (currentState?.state === "SELLER_BANK_NAME") {
    const data = currentState.data;

    setState(from, "SELLER_ACCOUNT_NUMBER", {
      ...data,
      bankName: text,
    });

    return await sock.sendMessage(from, {
      text: "Enter your Account Number.",
    });
  }

  if (currentState?.state === "SELLER_ACCOUNT_NUMBER") {
  const data = currentState.data;

  setState(from, "SELLER_ACCOUNT_NAME", {
    ...data,
    accountNumber: text,
  });

  return await sock.sendMessage(from, {
    text: "Enter your Account Name.",
  });
}


if (currentState?.state === "SELLER_ACCOUNT_NAME") {
  const data = currentState.data;

  setState(from, "SELLER_BUSINESS_NAME", {
    ...data,
    accountName: text,
  });

  return await sock.sendMessage(from, {
    text: "Enter your Business Name.",
  });
}

  if (currentState?.state === "SELLER_BUSINESS_NAME") {
    const data = currentState.data;

    setState(from, "SELLER_BUSINESS_ADDRESS", {
      ...data,
      businessName: text,
    });

    return await sock.sendMessage(from, {
      text: "Enter your Business Address.",
    });
  }

  if (currentState?.state === "SELLER_BUSINESS_ADDRESS") {
    const data = currentState.data;

    setState(from, "SELLER_BUSINESS_CAC", {
      ...data,
      businessAddress: text,
    });

    return await sock.sendMessage(from, {
      text: "Enter your Business CAC number.",
    });
  }

  if (currentState?.state === "SELLER_BUSINESS_CAC") {
    const data = currentState.data;

    setState(from, "SELLER_BVN", {
      ...data,
      businessCAC: text,
    });

    return await sock.sendMessage(from, {
      text: "Enter your BVN.",
    });
  }

  if (currentState?.state === "SELLER_BVN") {
    const data = currentState.data;

    setState(from, "SELLER_NIN", {
      ...data,
      bvn: text,
    });

    return await sock.sendMessage(from, {
      text: "Enter your NIN.",
    });
  }


  if (currentState?.state === "SELLER_NIN") { 
  const data = {
  ...currentState.data,
  nin: text,
  sellerChatJid: from,
};

  // const sellerPhone = data.phone || data.sellerPhone;
  // const sellerJid = phoneToJid(sellerPhone);

  const sellerPhone = data.phone || data.sellerPhone;
  const sellerJid = phoneToJid(sellerPhone);

const result = await registerSeller({
  jid: sellerJid,              // keep if you still want phone-based jid
  sellerChatJid: from,         // VERY IMPORTANT
  buyerJid: data.buyerJid,     // links this registration to the pending
                                // transaction even if the phone number the
                                // seller types here doesn't match what the
                                // buyer originally entered for them
  phone: sellerPhone,
  fullName: data.fullName,
  email: data.email,
  bankName: data.bankName,
  accountNumber: data.accountNumber,
  accountName: data.accountName,
  businessName: data.businessName,
  businessAddress: data.businessAddress,
  businessCAC: data.businessCAC,
  bvn: data.bvn,
  nin: data.nin,
});


  if (!result?.success) {
    return await sock.sendMessage(from, {
      text: `We couldn't save your seller profile right now due to a technical issue.

Please reply with your NIN again to retry.`,
    });
  }

  // If a buyer had already paid into escrow while this seller was still
  // mid-registration, the backend's registerSeller call above already sent
  // the "delivery date" prompt and set SELLER_WAITING_DELIVERY_DATE via the
  // internal bridge. Don't overwrite that with SELLER_READY_FOR_PAYMENT here
  // - that race is exactly what left sellers stuck seeing "still confirming
  // your payment details" forever after replying with a real date.
  if (result.caughtUpTransactionId) {
    return await sock.sendMessage(from, {
      text: `*Registration Complete!*

Your seller profile has been saved successfully.`,
    });
  }

  setState(from, "SELLER_READY_FOR_PAYMENT", data);
  

  return await sock.sendMessage(from, {
    text: `*Registration Complete!*

Your seller profile has been saved successfully.`,
  });
}

  // ===============================
  // SELLER DELIVERY FLOW
  // ===============================
  if (currentState?.state === "SELLER_WAITING_DELIVERY_DATE") {
    const data = currentState.data;

    setState(from, "SELLER_WAITING_DELIVERY_TIME", {
      ...data,
      deliveryDate: text,
    });

    return await sock.sendMessage(from, {
      text: `Great.

Now enter the delivery time.

Example:
2:00 PM`,
    });
  }

  if (currentState?.state === "SELLER_WAITING_DELIVERY_TIME") {
    const data = currentState.data;

    const updatedData = {
      ...data,
      deliveryTime: text,
    };

    setState(from, "SELLER_WAITING_DISPATCH_CONFIRMATION", updatedData);

    await sock.sendMessage(data.buyerJid, {
      text: `*Seller Delivery Scheduled*

The seller has scheduled delivery.

Date: ${updatedData.deliveryDate}
Time: ${updatedData.deliveryTime}

We'll notify you again once the seller confirms dispatch.`,
    });

    return await sock.sendMessage(from, {
      text: `*Delivery schedule saved.*

When you have dispatched the item, reply:

*1*. Item Dispatched`,
    });
  }

if (currentState?.state === "SELLER_WAITING_DISPATCH_CONFIRMATION") {
  if (!isAffirmativeReply(text)) {
    return await sock.sendMessage(from, {
      text: "Reply with:\n\n*1*. Item Dispatched\n\n(or just tell me naturally, e.g. \"dispatched\" or \"sent it\")",
    });
  }

  const data = currentState.data;

  setState(from, "SELLER_WAITING_DELIVERY_CONFIRMATION", data);

  // move buyer to delivery confirmation state
setState(data.buyerJid, "WAITING_DELIVERY_CONFIRMATION", {
  transactionId: data.transactionId,
  sellerJid: data.sellerJid || from,
  sellerPhone: data.sellerPhone || data.phone,
});
  await sock.sendMessage(data.buyerJid, {
    text: `*Good news!*

The seller has confirmed the item has been dispatched.

Once you receive the item, reply:

*1*. Item Received`,
  });

  return await sock.sendMessage(from, {
    text: `*Dispatch confirmed*.

Waiting for buyer confirmation.`,
  });
}

  if (currentState?.state === "SELLER_WAITING_DELIVERY_CONFIRMATION") {
    const data = currentState.data;
    const normalized = text.trim().toLowerCase();

    if (normalized === "1" || normalized.includes("check")) {
      if (data.buyerJid) {
        await sock.sendMessage(data.buyerJid, {
          text: `*Quick check-in from TRUZT - has the item arrived yet?*

*1*. Yes, I've received it
*2*. Not yet, still waiting`,
        });
      }

      return await sock.sendMessage(from, {
        text: `We've asked the buyer to confirm their delivery status - we'll let you know what they say.`,
      });
    }

    return await sock.sendMessage(from, {
      text: `Waiting for the buyer to confirm delivery.

Once the buyer confirms receiving the item, TruZt will automatically release your payment. We'll notify you immediately.

*1*. Check Delivery Status`,
    });
  }

  // ===============================
  // STUCK STATE SAFETY NET
  // ===============================
  // SELLER_READY_FOR_PAYMENT is set right after registration completes and is
  // meant to be immediately overwritten by the backend when payment is
  // confirmed (-> SELLER_WAITING_DELIVERY_DATE). If the seller is still here,
  // the backend's setBotState call for that transition didn't land - tell
  // them plainly instead of the generic "couldn't understand" message, which
  // just looks like the bot ignoring valid input.
  if (currentState?.state === "SELLER_READY_FOR_PAYMENT") {
    return await sock.sendMessage(from, {
      text: `*We're still confirming your payment details on our end - this shouldn't take long.*

If this message persists for more than a few minutes, please contact TRUZT support with your registered phone number so we can check on it.`,
    });
  }

  // ===============================
  // FALLBACK
  // ===============================
  return await sock.sendMessage(from, {
    text: `I couldn't understand your response. Please follow the current prompt.`,
  });
};
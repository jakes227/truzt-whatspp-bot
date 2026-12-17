require("dotenv").config();

const { createTransaction } = require("./services/apiService");

async function test() {
  const response = await createTransaction({
    buyerPhone: "2348104384009",
    sellerPhone: "2349161729605",
    category: "Food",
    itemDescription: "Rice",
    amount: 9000,
  });

  console.log("Response from Backend:");
  console.log(response);
}

test();
const axios = require("axios");

const API_BASE_URL = process.env.BACKEND_URL || "http://localhost:5000/api";

async function createTransaction(data) {
  try {
    const response = await axios.post(`${API_BASE_URL}/transactions`, data);
    return response.data;
  } catch (error) {
    console.log("createTransaction error:", error.response?.data || error.message);
    return null;
  }
}

async function getSellerByPhone(phone) {
  try {
    const response = await axios.get(`${API_BASE_URL}/seller/by-phone/${encodeURIComponent(phone)}`);
    return response.data;
  } catch (error) {
    console.log("getSellerByPhone error:", error.response?.data || error.message);
    return null;
  }
}

async function initializePayment(data) {
  try {
    const response = await axios.post(`${API_BASE_URL}/payments/initialize`, data);
    return response.data;
  } catch (error) {
    console.log("initializePayment error:", error.response?.data || error.message);
    return null;
  }
}

async function verifyPayment(reference) {
  try {
    const response = await axios.get(`${API_BASE_URL}/payments/verify/${reference}`);
    return response.data;
  } catch (error) {
    console.log("verifyPayment error:", error.response?.data || error.message);
    return null;
  }
}

async function releasePaymentToSeller(transactionId) {
  try {
    const response = await axios.post(`${API_BASE_URL}/payments/release`, {
      transactionId,
    });
    return response.data;
  } catch (error) {
    console.log("releasePaymentToSeller error:", error.response?.data || error.message);
    return null;
  }
}


async function getTransactionsByUser(jid) {
  try {
    const response = await axios.get(`${API_BASE_URL}/transactions/by-user/${encodeURIComponent(jid)}`);
    return response.data;
  } catch (error) {
    console.log("getTransactionsByUser error:", error.response?.data || error.message);
    return { success: false };
  }
}


async function registerSeller(data) {
  try {
    const response = await axios.post(`${API_BASE_URL}/seller/register`, data);
    return response.data;
  } catch (error) {
    console.log("registerSeller error:", error.response?.data || error.message);
    return null;
  }
}

 
module.exports = {
  createTransaction,
  initializePayment,
  verifyPayment,
  releasePaymentToSeller,
  registerSeller,
  getSellerByPhone,
  getTransactionsByUser
};
const {
    getState,
} = require("../services/stateService");

const menuHandler = require("./menuHandler");

module.exports = async function buyerHandler(sock, from, text) {

    const currentState = getState(from);

    console.log("Buyer State:", currentState);

    // Send every buyer message to the menu handler
    return await menuHandler(sock, from, text);

};
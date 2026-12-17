const { normalizeJid } = require("../utils/jid");

const userStates = new Map();

function setState(userId, state, data = {}) {
  userStates.set(normalizeJid(userId), {
    state,
    data,
  });
}

function getState(userId) {
  return userStates.get(normalizeJid(userId));
}

function clearState(userId) {
  userStates.delete(normalizeJid(userId));
}

function clearAllStates() {
  userStates.clear();
}

module.exports = {
  setState,
  getState,
  clearState,
  clearAllStates,
};

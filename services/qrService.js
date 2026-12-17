let latestQR = null;

function setQR(qr) {
  latestQR = qr;
}

function getQR() {
  return latestQR;
}

module.exports = {
  setQR,
  getQR,
};
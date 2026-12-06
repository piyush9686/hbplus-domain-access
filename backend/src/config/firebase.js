const admin = require("firebase-admin");
const path = require("path");

const serviceAccountPath =
  process.env.NODE_ENV === "production"
    ? "/etc/secrets/serviceAccountKey.json"
    : path.resolve(__dirname, "../../config/serviceAccountKey.json");

const serviceAccount = require(serviceAccountPath);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

module.exports = { admin, db };
import serviceAccount from "./serviceAccountKey.json" with { type: "json" };
import admin from "firebase-admin";

const firebase = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

export default firebase
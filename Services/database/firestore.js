import { getFirestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import firebase from '../utils/firebase.js';

const db = getFirestore(firebase);

db.FieldValue = FieldValue;

export default db;
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";

export const getEmigrants = async (collectionName) => {
  const snapshot = await getDocs(collection(db, collectionName));
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const addEmigrant = async (collectionName, data) => {
  await addDoc(collection(db, collectionName), data);
};

export const updateEmigrant = async (collectionName, id, data) => {
  const ref = doc(db, collectionName, id);
  await updateDoc(ref, data);
};

export const deleteEmigrant = async (collectionName, id) => {
  const ref = doc(db, collectionName, id);
  await deleteDoc(ref);
};

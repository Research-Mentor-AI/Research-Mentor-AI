
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail
} from "firebase/auth";

import { auth } from "./firebase";

// Register a new student
export async function registerUser(name, email, password) {
  const result = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  await updateProfile(result.user, {
    displayName: name
  });

  return result.user;
}

// Login existing student
export async function loginUser(email, password) {
  const result = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return result.user;
}

// Logout
export async function logoutUser() {
  await signOut(auth);
}

// Forgot password
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

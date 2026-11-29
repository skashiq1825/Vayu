// Import Firebase Authentication
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    updateProfile,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Import Firebase Auth instance
import { auth, db } from "./firebase.js";


// =====================================
// 1. CREATE ACCOUNT / SIGNUP
// =====================================

export async function signupUser(name, email, password) {
    const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
    );

    const user = userCredential.user;

    // Save user's display name
    await updateProfile(user, {
        displayName: name
    });

    // Create user's Firestore profile
    await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        fullName: name,
        email: user.email,
        createdAt: serverTimestamp(),

        location: null,

        preferences: {
            notifications: true,
            locationAccess: false
        }
    });

    return user;
}

// =====================================
// 2. LOGIN USER
// =====================================

export async function loginUser(email, password) {

    const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
    );

    return userCredential.user;
}


// =====================================
// 3. LOGOUT USER
// =====================================

export async function logoutUser() {

    await signOut(auth);

}


// =====================================
// 4. FORGOT PASSWORD
// =====================================

export async function resetUserPassword(email) {

    await sendPasswordResetEmail(auth, email);

}

// =====================================
// 5. AUTH SESSION LISTENER
// =====================================

export function observeAuthState(callback) {
    return onAuthStateChanged(auth, (user) => {
        callback(user);
    });
}
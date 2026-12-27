"use client";

import { useState, useEffect } from "react";
import { FirebaseError } from "firebase/app";
import {
  auth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from "@/lib/firebase";

/**
 * Sign-in gate for internal team pages. Any Firebase account can sign in here,
 * but Firestore security rules only let accounts listed in the `staff`
 * collection read internal data, so the page itself decides access by whether
 * that read succeeds.
 */
export default function StaffAuth({
  title,
  children,
}: {
  title: string;
  children: (user: User, signOutUser: () => Promise<void>) => React.ReactNode;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      if (err instanceof FirebaseError) {
        switch (err.code) {
          case "auth/invalid-credential":
          case "auth/wrong-password":
          case "auth/user-not-found":
          case "auth/invalid-email":
            setError("Invalid email or password.");
            break;
          case "auth/too-many-requests":
            setError("Too many failed attempts. Please wait a few minutes and try again.");
            break;
          case "auth/network-request-failed":
            setError("Network error. Check your connection and try again.");
            break;
          default:
            setError(`Sign-in error: ${err.code}`);
        }
      } else {
        setError("An unexpected error occurred. Please try again.");
      }
      setPassword("");
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    setEmail("");
    setPassword("");
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-gray-50">
        <div className="text-gray-600">Loading…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">{title}</h1>
          <p className="text-sm text-gray-600 mb-6 text-center">Bettar team sign-in</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staff-email" className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                id="staff-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#002D72] focus:border-transparent text-gray-900"
                required
                autoFocus
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="staff-password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                id="staff-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#002D72] focus:border-transparent text-gray-900"
                required
                autoComplete="current-password"
              />
            </div>
            {error && (
              <div className="text-red-600 text-sm text-center" role="alert">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={isSigningIn}
              className="w-full bg-[#002D72] text-white py-2 rounded-lg font-semibold hover:bg-[#002459] transition-colors disabled:opacity-60"
            >
              {isSigningIn ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children(user, signOutUser)}</>;
}

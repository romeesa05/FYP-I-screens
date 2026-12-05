/*
 * Authentication hooks — placeholders until Firebase Authentication is connected (SRS 3.3).
 * Replace the body of each function with the Firebase call; the screens only await the promise.
 */

export const isValidEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email.trim());

/**
 * UC-USER-03 Reset Password. With Firebase: sendPasswordResetEmail(auth, email).
 * Always resolves the same way whether or not the email is registered, so the screen never
 * reveals which emails have accounts (UC-USER-03, alternate 3a).
 */
export async function sendPasswordReset(email: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 700)); // simulate the network round-trip
  void email;
}

/** "s••••@example.com" — shows enough to recognise the address without displaying it in full. */
export function maskEmail(email: string) {
  const [user, domain] = email.trim().split('@');
  if (!user || !domain) return email;
  return `${user[0]}${'•'.repeat(Math.max(2, Math.min(5, user.length - 1)))}@${domain}`;
}

/**
 * convex/auth.ts
 *
 * Convex Auth setup — Google OAuth + Password.
 */

import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";

// Email/password only. Google OAuth retiré sur demande user (Phase 9 Google
// Calendar utilisera un OAuth flow séparé sur convex.site sans toucher au sign-in).
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
	providers: [Password],
});

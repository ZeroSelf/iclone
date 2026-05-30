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
	callbacks: {
		async createOrUpdateUser(ctx, args) {
			if (args.existingUserId) return args.existingUserId;

			// First user on this deployment becomes admin/owner.
			const anyUser = await ctx.db.query("users").first();
			const isFirstUser = anyUser === null;

			const email =
				typeof args.profile.email === "string" ? args.profile.email : undefined;
			const name =
				typeof args.profile.name === "string"
					? (args.profile.name as string)
					: undefined;

			return await ctx.db.insert("users", {
				email,
				name,
				...(isFirstUser ? { isAdmin: true, role: "admin" as const } : {}),
			});
		},
	},
});

/**
 * convex/auth.ts
 *
 * Convex Auth setup — Google OAuth + Password.
 */

import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

declare const process: { env: Record<string, string | undefined> };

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

			// This is a personal tool on a public address. Only the first person, or the
			// addresses in ALLOWED_SIGNUP_EMAILS (comma separated), can open an account.
			const allowed = (process.env.ALLOWED_SIGNUP_EMAILS ?? "")
				.split(",")
				.map((e) => e.trim().toLowerCase())
				.filter(Boolean);
			const isAllowed = allowed.length
				? Boolean(email && allowed.includes(email.trim().toLowerCase()))
				: isFirstUser;
			if (!isAllowed) throw new ConvexError("Les inscriptions sont fermées");

			return await ctx.db.insert("users", {
				email,
				name,
				...(isFirstUser ? { isAdmin: true, role: "admin" as const } : {}),
			});
		},
	},
});

/**
 * src/middleware.ts — Convex Auth Next.js middleware.
 *
 * Protège les routes dashboard ; redirige vers /login si non authentifié.
 */

import {
	convexAuthNextjsMiddleware,
	createRouteMatcher,
	nextjsMiddlewareRedirect,
} from "@convex-dev/auth/nextjs/server";

const isProtectedRoute = createRouteMatcher([
	"/dashboard(.*)",
	"/events(.*)",
	"/crm(.*)",
	"/settings(.*)",
	"/team(.*)",
	"/analytics(.*)",
]);

const isAuthRoute = createRouteMatcher(["/login", "/signup"]);
const isPublicAlways = createRouteMatcher(["/reset"]);

export default convexAuthNextjsMiddleware(
	async (request, { convexAuth }) => {
		if (isPublicAlways(request)) return;

		const isAuthed = await convexAuth.isAuthenticated();

		if (isProtectedRoute(request) && !isAuthed) {
			return nextjsMiddlewareRedirect(request, "/login");
		}

		if (isAuthRoute(request) && isAuthed) {
			return nextjsMiddlewareRedirect(request, "/dashboard");
		}
	},
	{ verbose: false },
);

export const config = {
	matcher: [
		"/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
	],
};

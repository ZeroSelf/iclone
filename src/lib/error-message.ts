import { ConvexError } from "convex/values";

// In production Convex hides plain errors: only a ConvexError carries its message.
export function errorMessage(err: unknown): string {
	if (err instanceof ConvexError && typeof err.data === "string")
		return err.data;
	return "Ça n'a pas marché. Réessaie dans un instant.";
}

// Creates the login keys Convex Auth needs and stores them on the current deployment.
//   node scripts/auth-keys.mjs           (dev)
//   node scripts/auth-keys.mjs --prod    (production)
import { execFileSync } from "node:child_process";
import { exportJWK, exportPKCS8, generateKeyPair } from "jose";

const target = process.argv.includes("--prod") ? ["--prod"] : [];
const { publicKey, privateKey } = await generateKeyPair("RS256", {
	extractable: true,
});
const values = {
	JWT_PRIVATE_KEY: (await exportPKCS8(privateKey)).trimEnd().replace(/\n/g, " "),
	JWKS: JSON.stringify({
		keys: [{ use: "sig", ...(await exportJWK(publicKey)) }],
	}),
};
for (const [name, value] of Object.entries(values)) {
	execFileSync("npx", ["convex", "env", "set", ...target, name], {
		input: value,
		stdio: ["pipe", "ignore", "inherit"],
	});
	console.log(`${name} set`);
}

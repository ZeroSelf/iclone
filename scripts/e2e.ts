// End to end check of the booking rules, against a LOCAL Convex only.
//   npx convex dev   (in another terminal), then: bun scripts/e2e.ts
// Creates an owner with a random password, books, cancels, moves, then cleans up.
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";

const url = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url))
	throw new Error("Local Convex only");

const c = new ConvexHttpClient(url);
let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
	if (!ok) failed++;
	console.log(`${ok ? "ok  " : "FAIL"} ${name}`, ok ? "" : (detail ?? ""));
}
const slug = "coaching-personnalis-1h";
const uid = () => crypto.randomUUID().slice(0, 8);
const person = (over = {}) => {
	const id = uid();
	return {
		slug,
		sessionId: crypto.randomUUID(),
		firstName: "Test",
		lastName: id,
		phone: `+32 4${Math.floor(10_000_000 + Math.random() * 89_999_999)}`,
		email: `test-${id}@example.com`,
		formAnswers: JSON.stringify({ "Ton blocage actuel ?": `réponse ${id}` }),
		timezone: "Europe/Brussels",
		...over,
	};
};
const brussels = (ms: number) =>
	new Intl.DateTimeFormat("fr-BE", {
		timeZone: "Europe/Brussels",
		hour: "2-digit",
		minute: "2-digit",
	}).format(ms);

async function openDays() {
	const out: number[] = [];
	const now = new Date();
	for (const add of [0, 1]) {
		const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() + add, 1));
		const [year, month] = [d.getUTCFullYear(), d.getUTCMonth()];
		const days = await c.query(api.bookings.getAvailableDays, {
			slug,
			year,
			month,
		});
		out.push(...days.map((x) => Date.UTC(year, month, x)));
	}
	return out;
}
const slotsOf = (dateMs: number, rescheduleToken?: string) =>
	c.query(api.bookings.getAvailableSlotsStatic, {
		slug,
		dateMs,
		rescheduleToken,
	});

// Strangers cannot open an account once the owner exists.
const stranger = await c
	.action(api.auth.signIn, {
		provider: "password",
		params: {
			email: `x-${uid()}@example.com`,
			password: crypto.randomUUID(),
			flow: "signUp",
		},
	})
	.then(
		() => "created",
		() => "refused",
	);
check("a stranger cannot create an account", stranger === "refused", stranger);

const days = await openDays();
check("14 day window", days.length >= 13 && days.length <= 15, days.length);
const day = days[days.length - 2]!;
const slots = await slotsOf(day);
check(
	"16:00 to 17:15, every 15 minutes",
	slots.map((s) => brussels(s.time)).join() ===
		"16:00,16:15,16:30,16:45,17:00,17:15",
	slots.map((s) => brussels(s.time)),
);
const at = (hhmm: string) => slots.find((s) => brussels(s.time) === hhmm)!.time;

const a = person({ startTime: at("16:00") });
const A = await c.action(api.bookings.createBookingChecked, a as never);
check("books 16:00", A.ok === true, A);
if (!A.ok) process.exit(1);

const after = (await slotsOf(day)).map((s) => brussels(s.time));
check(
	"leaves 17:00 and 17:15 (45 min + 5 min buffer)",
	after.join() === "17:00,17:15",
	after,
);

const same = await c.action(
	api.bookings.createBookingChecked,
	person({ startTime: at("16:15") }) as never,
);
check("refuses an overlapping time", same.ok === false, same);

const odd = await c.action(
	api.bookings.createBookingChecked,
	person({ startTime: at("17:00") + 7 * 60_000 }) as never,
);
check("refuses a time that is not offered (17:07)", odd.ok === false, odd);

const far = await c.action(
	api.bookings.createBookingChecked,
	person({ startTime: at("17:00") + 60 * 86_400_000 }) as never,
);
check("refuses a day outside the window", far.ok === false, far);

const twice = await c.action(api.bookings.createBookingChecked, {
	...a,
	sessionId: crypto.randomUUID(),
	startTime: at("17:00"),
} as never);
check("same person cannot hold two future calls", twice.ok === false, twice);

const race = await Promise.all(
	[1, 2, 3, 4, 5].map(() =>
		c.action(
			api.bookings.createBookingChecked,
			person({ startTime: at("17:00") }) as never,
		),
	),
);
const winners = race.filter((r) => r.ok);
check("5 people on one slot: exactly 1 wins", winners.length === 1, race);

check("a full day is no longer shown", !(await openDays()).includes(day));

// Move A: its own booking must not block it.
const own = (await slotsOf(day, A.rescheduleToken)).map((s) =>
	brussels(s.time),
);
check("moving shows its own time as free", own.includes("16:00"), own);
const other = days[days.length - 4]!;
const target = (await slotsOf(other, A.rescheduleToken))[2]!;
await c.mutation(api.bookings.rescheduleByToken, {
	token: A.rescheduleToken,
	newStartTime: target.time,
	timezone: "Europe/Brussels",
});
check("moving frees the old day", (await openDays()).includes(day));
const moved = await c.query(api.bookings.getByRescheduleToken, {
	token: A.rescheduleToken,
});
check("booking has its new time", moved?.startTime === target.time);
check(
	"answers are kept on the booking",
	Boolean(moved?.formAnswers?.includes("réponse")),
	moved?.formAnswers,
);

for (const w of [A, ...winners])
	if (w.ok)
		await c.mutation(api.bookings.cancelByToken, { token: w.cancelToken });
check("cancelling frees everything", (await slotsOf(day)).length === 6);

console.log(failed ? `${failed} failed` : "all good");
process.exit(failed ? 1 : 0);

// Sacha's real booking setup. Run once after creating the owner account:
//   npx convex run architectes:setup
// Safe to run again: it never overwrites what was changed in the dashboard.

import { internalMutation } from "./_generated/server";

const TIMEZONE = "Europe/Brussels";

const CALL = {
	name: "Coaching personnalisé 1H",
	description:
		"Important, viens avec tes questions et TA problématique à résoudre",
	durationMinutes: 45,
	bufferBeforeMinutes: 5,
	bufferAfterMinutes: 5,
	slotIncrementMinutes: 15,
	timeFormat: "h24" as const,
	timezone: TIMEZONE,
	color: "#0236C2",
	rangeType: "rolling" as const,
	minimumNoticeHours: 2,
	allowReschedule: true,
	preventDoubleBooking: true,
	rescheduleWithSameHost: true,
	priorityMode: "manual" as const,
	location: "googleMeet" as const,
	confirmationRedirectUrl:
		"https://confirmation-layn-confirmation-layn.vercel.app/",
	isActive: true,
};

// Same addresses as on iClosed, so old links only need a new domain.
const LINKS = [
	{ slug: "coaching-avec-sacha", rangeDays: 5 },
	{ slug: "coaching-personnalis-1h", rangeDays: 14 },
	{ slug: "questionnaire", rangeDays: 14 },
];

// Phone, name and email are asked first, by the form itself.
const QUESTIONS = [
	{
		type: "single_select" as const,
		label: "Quelle est ton activité",
		required: false,
		options: ["Étudiant", "Salarié", "Entrepreneur", "Athlète"],
	},
	{
		type: "short_text" as const,
		label: "Ton blocage actuel ?",
		required: true,
	},
	{
		type: "short_text" as const,
		label: "Quel est ton objectif à horizon de 1 an",
		required: true,
	},
	{
		type: "yes_no" as const,
		label:
			"Mes méthodes sont considérées comme non conventionnelles, penses-tu que je peux t'aider ?",
		required: true,
	},
];

export const setup = internalMutation({
	args: {},
	handler: async (ctx) => {
		const owner = (await ctx.db.query("users").collect()).find(
			(u) => u.isAdmin,
		);
		if (!owner) throw new Error("Crée d'abord ton compte sur /signup");
		const done: string[] = [];

		if (!owner.defaultTimezone)
			await ctx.db.patch(owner._id, { defaultTimezone: TIMEZONE });

		const hours = await ctx.db
			.query("userAvailability")
			.withIndex("by_userId", (q) => q.eq("userId", owner._id))
			.first();
		if (!hours) {
			for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++)
				await ctx.db.insert("userAvailability", {
					userId: owner._id,
					dayOfWeek,
					startMinute: 16 * 60,
					endMinute: 18 * 60,
				});
			done.push("horaires");
		}

		for (const link of LINKS) {
			const existing = await ctx.db
				.query("events")
				.withIndex("by_slug", (q) => q.eq("slug", link.slug))
				.first();
			if (existing) continue;
			const eventId = await ctx.db.insert("events", { ...CALL, ...link });
			await ctx.db.insert("eventHosts", {
				eventId,
				userId: owner._id,
				priority: "high",
				createdAt: Date.now(),
			});
			for (const [order, question] of QUESTIONS.entries())
				await ctx.db.insert("eventQuestions", { eventId, order, ...question });
			done.push(link.slug);
		}
		return done;
	},
});

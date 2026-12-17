"use client";

import { useQuery } from "convex/react";
import { Eye, PhoneCall, TrendingUp, Users, Video } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
	AnimatedKpiGrid,
	AnimatedKpiItem,
	KpiCard,
} from "@/components/dashboard/kpi-card";
import { PageHeader } from "@/components/dashboard/page-header";
import { SetupChecklist } from "@/components/dashboard/setup-checklist";
import { api } from "../../../../convex/_generated/api";

const DAY = 24 * 60 * 60 * 1000;

const whenFormat = new Intl.DateTimeFormat("fr-FR", {
	weekday: "long",
	day: "numeric",
	month: "long",
	hour: "2-digit",
	minute: "2-digit",
});

export default function DashboardPage() {
	const [now] = useState(() => Date.now());
	// The end is in the future so that bookings made while the page is open count.
	const stats = useQuery(api.analytics.getFunnelStats, {
		startMs: now - 30 * DAY,
		endMs: now + DAY,
	});
	const upcoming = useQuery(api.bookings.listUpcoming, { now });

	const show = (n?: number) => (n === undefined ? "…" : n.toLocaleString("fr"));
	const kpis = [
		{ label: "Visites", value: show(stats?.pageViews), icon: Eye },
		{ label: "Contacts", value: show(stats?.contacts), icon: Users },
		{ label: "Appels réservés", value: show(stats?.calls), icon: PhoneCall },
		{
			label: "Contacts devenus appels",
			value: stats ? `${stats.contactsToCallsPct} %` : "…",
			icon: TrendingUp,
		},
	];

	return (
		<div className="animate-fade-in">
			<PageHeader title="Bonjour" description="Les 30 derniers jours" />

			<SetupChecklist />

			<AnimatedKpiGrid>
				{kpis.map((kpi) => (
					<AnimatedKpiItem key={kpi.label}>
						<KpiCard {...kpi} />
					</AnimatedKpiItem>
				))}
			</AnimatedKpiGrid>

			<section className="card-premium mt-8">
				<h2 className="text-base font-semibold font-[family-name:var(--font-display)] text-[var(--ink)]">
					Prochains appels
				</h2>
				{upcoming?.length === 0 && (
					<p className="py-8 text-sm text-[var(--ink-muted)]">
						Aucun appel prévu. Partage ton lien de réservation depuis la page
						Événements.
					</p>
				)}
				<ul className="mt-3 divide-y divide-[var(--border)]">
					{upcoming?.map((call) => (
						<li key={call._id} className="flex items-center gap-4 py-3">
							<div className="min-w-0 flex-1">
								{call.leadId ? (
									<Link
										href={`/crm/${call.leadId}`}
										className="text-sm font-medium text-[var(--ink)] hover:text-[var(--brand)]"
									>
										{call.name}
									</Link>
								) : (
									<span className="text-sm font-medium text-[var(--ink)]">
										{call.name}
									</span>
								)}
								<p className="text-sm text-[var(--ink-muted)] first-letter:uppercase">
									{whenFormat.format(call.startTime)}
								</p>
							</div>
							{call.meetUrl && (
								<a
									href={call.meetUrl}
									target="_blank"
									rel="noreferrer"
									className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand)]"
								>
									<Video className="w-4 h-4" />
									Rejoindre
								</a>
							)}
						</li>
					))}
				</ul>
			</section>
		</div>
	);
}

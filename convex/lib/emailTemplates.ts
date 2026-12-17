// Email templates for Phase 12 — iClone transactional emails via Resend.
//
// Design: premium blue Endosia (#0236C2 / cream #FAFBFE), Inter / system stack,
// max-width 600px, responsive-safe table layout.
//
// Security: all user-controlled strings MUST be passed through escapeHtml()
// before interpolation to prevent HTML injection in host notification emails.

// ============================================================
// Helpers
// ============================================================

export function escapeHtml(input: string | undefined | null): string {
	if (!input) return "";
	return String(input)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function formatDateFR(ts: number, timezone: string): string {
	return new Intl.DateTimeFormat("fr-FR", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		timeZone: timezone,
	}).format(new Date(ts));
}

// Base layout — shared chrome for all templates
function baseLayout(content: string): string {
	return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Les Architectes</title>
</head>
<body style="margin:0;padding:0;background:#031953;font-family:'Inter',-apple-system,'Helvetica Neue',Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#031953;min-height:100vh">
    <tr>
      <td align="center" style="padding:40px 16px 56px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">

          <!-- Logo header -->
          <tr>
            <td align="center" style="padding:0 0 28px">
              <span style="font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;color:#FFFFFF">Les Architectes</span>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:#FFFFFF;border-radius:16px;overflow:hidden">
              <!-- Body -->
              <div style="padding:40px 40px 36px">
                ${content}
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Blue CTA button
function ctaButton(label: string, url: string): string {
	return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 8px">
  <tr>
    <td align="center">
      <a href="${url}" style="display:inline-block;background:#0236C2;color:#FFFFFF;padding:13px 32px;border-radius:10px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.01em;box-shadow:0 4px 14px rgba(2,54,194,0.3)">${label}</a>
    </td>
  </tr>
</table>`;
}

// Ghost / secondary link
function secondaryLink(label: string, url: string): string {
	return `<a href="${url}" style="color:#0236C2;text-decoration:underline;font-size:13px;font-weight:500">${label}</a>`;
}

// Info block (date, event, etc.)
function infoBlock(lines: string[]): string {
	return `
<div style="background:#F3F6FD;border:1px solid #D5DEF5;border-radius:12px;padding:20px 22px;margin:24px 0">
  ${lines.join("\n  ")}
</div>`;
}

// ============================================================
// 1. Booking confirmation — prospect
// ============================================================

export interface BookingConfirmationArgs {
	prospectName: string;
	prospectFirstName: string;
	eventName: string;
	dateTime: string; // pre-formatted
	hostName: string | null;
	meetUrl?: string | null;
	cancelUrl: string;
	rescheduleUrl: string;
}

export function bookingConfirmationTemplate(
	args: BookingConfirmationArgs,
): string {
	const {
		prospectFirstName,
		eventName,
		dateTime,
		hostName,
		meetUrl,
		cancelUrl,
		rescheduleUrl,
	} = args;

	const meetSection = meetUrl
		? `<p style="margin:16px 0 0;font-size:14px;color:#56648C;line-height:1.6">
        <strong style="color:#031953">Lien de réunion&nbsp;:</strong><br>
        <a href="${meetUrl}" style="color:#0236C2;word-break:break-all">${meetUrl}</a>
      </p>`
		: `<p style="margin:16px 0 0;font-size:13px;color:#66739A;line-height:1.6">Tu recevras le lien de réunion avant l'appel.</p>`;

	const hostLine = hostName
		? `<p style="margin:4px 0 0;font-size:13px;color:#56648C">Avec <strong style="color:#031953">${escapeHtml(hostName)}</strong></p>`
		: "";

	const content = `
<h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#031953;letter-spacing:-0.02em">Rendez-vous confirmé</h1>
<p style="margin:0 0 28px;font-size:14px;color:#56648C;line-height:1.6">Bonjour ${escapeHtml(prospectFirstName)}, ton rendez-vous est enregistré.</p>

${infoBlock([
	`<p style="margin:0;font-size:16px;font-weight:600;color:#031953">${escapeHtml(eventName)}</p>`,
	hostLine,
	`<p style="margin:8px 0 0;font-size:14px;color:#3B4A75">${escapeHtml(dateTime)}</p>`,
	meetSection,
])}

${meetUrl ? ctaButton("Rejoindre l'appel", meetUrl) : ""}

<p style="margin:20px 0 0;font-size:13px;color:#66739A;line-height:1.7;text-align:center">
  Besoin de changer ? &nbsp;${secondaryLink("Déplacer", rescheduleUrl)}&nbsp;&nbsp;·&nbsp;&nbsp;${secondaryLink("Annuler", cancelUrl)}
</p>`;

	return baseLayout(content);
}

// ============================================================
// 2. Host notification — internal team member
// ============================================================

export interface HostNotificationArgs {
	hostName: string | null;
	prospectName: string;
	eventName: string;
	dateTime: string;
	meetUrl?: string | null;
	prospectEmail?: string | null;
	prospectPhone: string;
	customAnswers?: Record<string, string>;
	dashboardUrl: string;
}

export function hostNotificationTemplate(args: HostNotificationArgs): string {
	const {
		hostName,
		prospectName,
		eventName,
		dateTime,
		meetUrl,
		prospectEmail,
		prospectPhone,
		customAnswers,
		dashboardUrl,
	} = args;

	const greeting = hostName ? `Bonjour ${escapeHtml(hostName)},` : "Bonjour,";

	const meetSection = meetUrl
		? `<p style="margin:12px 0 0;font-size:13px;color:#56648C">
        <strong style="color:#031953">Meet&nbsp;:</strong>
        <a href="${meetUrl}" style="color:#0236C2;margin-left:6px">${meetUrl}</a>
      </p>`
		: "";

	const answersSection =
		customAnswers && Object.keys(customAnswers).length > 0
			? `
<div style="margin:24px 0 0">
  <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#3B4A75;text-transform:uppercase;letter-spacing:0.06em">Réponses du formulaire</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
    ${Object.entries(customAnswers)
			.map(
				([q, a]) => `
    <tr>
      <td style="padding:8px 12px;font-size:13px;color:#56648C;vertical-align:top;width:40%;border-bottom:1px solid #E2E8F0">${escapeHtml(q)}</td>
      <td style="padding:8px 12px;font-size:13px;color:#031953;vertical-align:top;border-bottom:1px solid #E2E8F0">${escapeHtml(a)}</td>
    </tr>`,
			)
			.join("")}
  </table>
</div>`
			: "";

	const content = `
<h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#031953;letter-spacing:-0.02em">Nouveau rendez-vous</h1>
<p style="margin:0 0 28px;font-size:14px;color:#56648C;line-height:1.6">${escapeHtml(greeting)} un prospect vient de réserver.</p>

${infoBlock([
	`<p style="margin:0;font-size:16px;font-weight:600;color:#031953">${escapeHtml(prospectName)}</p>`,
	prospectEmail
		? `<p style="margin:4px 0 0;font-size:13px;color:#56648C">${escapeHtml(prospectEmail)}</p>`
		: "",
	`<p style="margin:2px 0 0;font-size:13px;color:#56648C">${escapeHtml(prospectPhone)}</p>`,
	`<p style="margin:10px 0 0;font-size:14px;color:#3B4A75"><strong style="color:#031953">${escapeHtml(eventName)}</strong>, ${escapeHtml(dateTime)}</p>`,
	meetSection,
])}

${answersSection}

${ctaButton("Voir ses informations", dashboardUrl)}`;

	return baseLayout(content);
}

// ============================================================
// 3. Reminder H-2 — prospect
// ============================================================

export interface ReminderArgs {
	prospectFirstName: string;
	eventName: string;
	dateTime: string;
	hostName: string | null;
	meetUrl?: string | null;
	cancelUrl: string;
}

export function reminderTemplate(args: ReminderArgs): string {
	const {
		prospectFirstName,
		eventName,
		dateTime,
		hostName,
		meetUrl,
		cancelUrl,
	} = args;

	const meetSection = meetUrl
		? ctaButton("Rejoindre la réunion", meetUrl)
		: `<p style="margin:20px 0;font-size:13px;color:#66739A;text-align:center">Tu recevras le lien de réunion avant l'appel.</p>`;

	const hostLine = hostName
		? `<p style="margin:4px 0 0;font-size:13px;color:#56648C">Avec <strong style="color:#031953">${escapeHtml(hostName)}</strong></p>`
		: "";

	const content = `
<h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#031953;letter-spacing:-0.02em">C'est dans 2 heures</h1>
<p style="margin:0 0 28px;font-size:14px;color:#56648C;line-height:1.6">Bonjour ${escapeHtml(prospectFirstName)}, on se parle bientôt.</p>

${infoBlock([
	`<p style="margin:0;font-size:16px;font-weight:600;color:#031953">${escapeHtml(eventName)}</p>`,
	hostLine,
	`<p style="margin:8px 0 0;font-size:14px;color:#3B4A75">${escapeHtml(dateTime)}</p>`,
])}

${meetSection}

<p style="margin:16px 0 0;font-size:13px;color:#66739A;line-height:1.7;text-align:center">
  Un empêchement ? &nbsp;${secondaryLink("Annuler le rendez-vous", cancelUrl)}
</p>`;

	return baseLayout(content);
}

// ============================================================
// 4. Cancellation — prospect
// ============================================================

export interface CancellationArgs {
	prospectFirstName: string;
	eventName: string;
	dateTime: string;
	reason?: string | null;
	rescheduleUrl?: string | null;
}

export function cancellationTemplate(args: CancellationArgs): string {
	const { prospectFirstName, eventName, dateTime, reason, rescheduleUrl } =
		args;

	const reasonLine = reason
		? `<p style="margin:10px 0 0;font-size:13px;color:#56648C;font-style:italic">Motif&nbsp;: ${escapeHtml(reason)}</p>`
		: "";

	const rescheduleSection = rescheduleUrl
		? ctaButton("Prendre un nouveau rendez-vous", rescheduleUrl)
		: "";

	const content = `
<h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#031953;letter-spacing:-0.02em">Rendez-vous annulé</h1>
<p style="margin:0 0 28px;font-size:14px;color:#56648C;line-height:1.6">Bonjour ${escapeHtml(prospectFirstName)}, ton rendez-vous est annulé.</p>

${infoBlock([
	`<p style="margin:0;font-size:15px;font-weight:600;color:#031953">${escapeHtml(eventName)}</p>`,
	`<p style="margin:6px 0 0;font-size:14px;color:#3B4A75">${escapeHtml(dateTime)}</p>`,
	reasonLine,
])}

${rescheduleSection}

<p style="margin:24px 0 0;font-size:13px;color:#66739A;line-height:1.7;text-align:center">Tu peux reprendre un créneau quand tu veux.</p>`;

	return baseLayout(content);
}

// ============================================================
// 5. Reschedule — prospect
// ============================================================

export interface RescheduleArgs {
	prospectFirstName: string;
	eventName: string;
	oldDateTime: string;
	newDateTime: string;
	hostName: string | null;
	meetUrl?: string | null;
	cancelUrl: string;
}

export function rescheduleTemplate(args: RescheduleArgs): string {
	const {
		prospectFirstName,
		eventName,
		oldDateTime,
		newDateTime,
		hostName,
		meetUrl,
		cancelUrl,
	} = args;

	const hostLine = hostName
		? `<p style="margin:4px 0 0;font-size:13px;color:#56648C">Avec <strong style="color:#031953">${escapeHtml(hostName)}</strong></p>`
		: "";

	const meetSection = meetUrl
		? `<p style="margin:12px 0 0;font-size:13px;color:#56648C">
        <strong style="color:#031953">Meet&nbsp;:</strong>
        <a href="${meetUrl}" style="color:#0236C2;margin-left:6px">${meetUrl}</a>
      </p>`
		: "";

	const content = `
<h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#031953;letter-spacing:-0.02em">Rendez-vous déplacé</h1>
<p style="margin:0 0 28px;font-size:14px;color:#56648C;line-height:1.6">Bonjour ${escapeHtml(prospectFirstName)}, ton rendez-vous a changé d'heure.</p>

<div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:14px 18px;margin:0 0 16px">
  <p style="margin:0;font-size:12px;font-weight:600;color:#9A3412;text-transform:uppercase;letter-spacing:0.06em">Ancien créneau</p>
  <p style="margin:4px 0 0;font-size:14px;color:#7C2D12;text-decoration:line-through">${escapeHtml(oldDateTime)}</p>
</div>

${infoBlock([
	`<p style="margin:0;font-size:12px;font-weight:600;color:#0236C2;text-transform:uppercase;letter-spacing:0.06em">Nouveau créneau</p>`,
	`<p style="margin:4px 0 0;font-size:16px;font-weight:600;color:#031953">${escapeHtml(newDateTime)}</p>`,
	`<p style="margin:6px 0 0;font-size:14px;color:#3B4A75">${escapeHtml(eventName)}</p>`,
	hostLine,
	meetSection,
])}

${meetUrl ? ctaButton("Rejoindre l'appel", meetUrl) : ""}

<p style="margin:20px 0 0;font-size:13px;color:#66739A;line-height:1.7;text-align:center">
  ${secondaryLink("Annuler le rendez-vous", cancelUrl)}
</p>`;

	return baseLayout(content);
}

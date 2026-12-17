import { Marcellus } from "next/font/google";
import type { ReactNode } from "react";

const serif = Marcellus({
	variable: "--font-serif",
	subsets: ["latin"],
	weight: "400",
});

export default function BookLayout({ children }: { children: ReactNode }) {
	return (
		<div
			className={`${serif.variable} book-shell min-h-dvh overflow-x-hidden flex flex-col`}
		>
			<header className="shrink-0 pt-7 md:pt-9 text-center">
				<p
					className="text-white text-lg md:text-xl uppercase tracking-[0.22em]"
					style={{ fontFamily: "var(--font-display)" }}
				>
					Les Architectes
				</p>
			</header>
			<main className="flex-1 flex items-center justify-center w-full px-4 sm:px-6 md:px-8 pt-6 pb-10 md:pb-14">
				<div className="w-full max-w-[920px]">{children}</div>
			</main>
		</div>
	);
}

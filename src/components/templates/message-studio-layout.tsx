import type { ReactNode } from "react";
import styles from "@/app/page.module.css";

type MessageStudioLayoutProps = {
	header: ReactNode;
	children: ReactNode;
};

export function MessageStudioLayout({
	header,
	children,
}: MessageStudioLayoutProps) {
	return (
		<main className={styles.appShell}>
			{header}
			{children}
		</main>
	);
}

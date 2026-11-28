"use client";

import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/molecules/theme-toggle";
import { Button } from "@/components/ui/button";
import buttonStyles from "@/components/ui/button.module.css";
import { THEME_KEY } from "@/features/message-studio/model";
import type { Theme } from "@/features/message-studio/types";
import styles from "@/app/not-found.module.css";

export function NotFoundScreen() {
	const [theme, setTheme] = useState<Theme>("light");
	const [canGoBack, setCanGoBack] = useState(false);
	const pathname = usePathname();
	// The 404 shell is prerendered as /_not-found; show the chip only when the
	// router reports the address that was actually opened.
	const openedPath =
		pathname && pathname !== "/_not-found" ? pathname : null;

	useEffect(() => {
		const currentTheme = document.documentElement.dataset.theme;
		if (currentTheme === "light" || currentTheme === "dark") {
			// Read the theme applied before paint to keep the toggle label in sync.
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setTheme(currentTheme);
		}
		// The back button only makes sense when this tab has an earlier entry.
		setCanGoBack(window.history.length > 1);
	}, []);

	function toggleTheme() {
		const nextTheme = theme === "light" ? "dark" : "light";
		setTheme(nextTheme);
		document.documentElement.dataset.theme = nextTheme;
		try {
			window.localStorage.setItem(THEME_KEY, nextTheme);
		} catch (error) {
			console.error("Não foi possível salvar a preferência de tema.", error);
		}
	}

	return (
		<div className={styles.page}>
			<header className={styles.topbar}>
				<Link
					aria-label="messagestudio — ir para o editor"
					className={styles.brand}
					href="/"
				>
					<span className={styles.brandMark}>
						<MessageSquare aria-hidden="true" size={17} />
					</span>
					<span>
						message<span className={styles.brandAccent}>studio</span>
					</span>
				</Link>
				<ThemeToggle onToggle={toggleTheme} theme={theme} />
			</header>
			<main className={styles.main}>
				<div className={styles.card}>
					<p className={styles.code}>404</p>
					<h1 className={styles.title}>Essa página não existe</h1>
					<p className={styles.description}>
						O endereço abaixo não corresponde a nenhuma tela do messagestudio.
						O editor fica na página inicial.
					</p>
					{openedPath ? (
						<p className={styles.pathChip}>
							<span className="visually-hidden">Endereço aberto: </span>
							{openedPath}
						</p>
					) : null}
					<div className={styles.actions}>
						<Link
							className={`${buttonStyles.button} ${buttonStyles.default} ${styles.action}`}
							href="/"
						>
							Ir para o editor
						</Link>
						{canGoBack ? (
							<Button
								className={styles.action}
								onClick={() => window.history.back()}
								type="button"
								variant="outline"
							>
								Voltar
							</Button>
						) : null}
					</div>
				</div>
			</main>
		</div>
	);
}

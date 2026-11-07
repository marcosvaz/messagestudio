import { KeyRound, MessageSquare } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/molecules/theme-toggle";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/features/message-studio/types";
import styles from "@/app/page.module.css";

type MessageStudioHeaderProps = {
	theme: Theme;
	hasBotToken: boolean;
	onToggleTheme: () => void;
	onOpenSettings: () => void;
};

export function MessageStudioHeader({
	theme,
	hasBotToken,
	onToggleTheme,
	onOpenSettings,
}: MessageStudioHeaderProps) {
	return (
		<header className={styles.topbar}>
			<Link aria-label="Discord Message Studio" className={styles.brand} href="/">
				<span className={styles.brandMark}>
					<MessageSquare aria-hidden="true" size={17} />
				</span>
				<span>
					message<span className={styles.brandAccent}>studio</span>
				</span>
			</Link>
			<div className={styles.topbarRight}>
				<ThemeToggle onToggle={onToggleTheme} theme={theme} />
				<span className={styles.connection}>
					<span /> Discord API v10
				</span>
				<Button
					aria-label="Abrir configurações do token"
					className={styles.settingsButton}
					onClick={onOpenSettings}
					type="button"
					variant="outline"
				>
					<KeyRound aria-hidden="true" size={15} />
					<span className={styles.settingsButtonLabel}>
						{hasBotToken ? "Token configurado" : "Configurar token"}
					</span>
				</Button>
			</div>
		</header>
	);
}

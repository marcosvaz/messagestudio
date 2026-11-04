import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/features/message-studio/types";
import styles from "@/app/page.module.css";

type ThemeToggleProps = {
	theme: Theme;
	onToggle: () => void;
};

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
	return (
		<Button
			aria-label={
				theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"
			}
			aria-pressed={theme === "dark"}
			className={styles.themeButton}
			onClick={onToggle}
			title={theme === "light" ? "Tema escuro" : "Tema claro"}
			type="button"
			variant="outline"
		>
			{theme === "light" ? (
				<Moon aria-hidden="true" size={16} />
			) : (
				<Sun aria-hidden="true" size={16} />
			)}
		</Button>
	);
}

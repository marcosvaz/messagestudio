import { ExternalLink, MessageSquare } from "lucide-react";
import { MessageText } from "@/components/molecules/message-text";
import { isHttpUrl } from "@/features/message-studio/model";
import type { DiscordComponent } from "@/features/message-studio/types";
import styles from "@/app/page.module.css";

function PreviewComponent({ component }: { component: DiscordComponent }) {
	if (component.type === 17) {
		const accent =
			typeof component.accent_color === "number" &&
			Number.isInteger(component.accent_color)
				? `#${component.accent_color.toString(16).padStart(6, "0")}`
				: "#5865f2";

		return (
			<section className={styles.container} style={{ borderLeftColor: accent }}>
				{(component.components ?? []).map((child, index) => (
					<PreviewComponent key={`${child.type}-${index}`} component={child} />
				))}
			</section>
		);
	}

	if (component.type === 10) {
		return (
			<div className={styles.textDisplay}>
				<MessageText content={component.content ?? ""} />
			</div>
		);
	}

	if (component.type === 14) {
		return <hr className={styles.divider} />;
	}

	if (component.type === 12) {
		return (
			<div className={styles.gallery}>
				{(component.items ?? []).map((item, index) => (
					<figure
						className={styles.galleryItem}
						key={`${item.media.url}-${index}`}
					>
						{item.media.url ? (
							<>
								{/* User-supplied image hosts cannot be enumerated in next.config. */}
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img alt={item.description ?? ""} src={item.media.url} />
								{item.description && (
									<figcaption>{item.description}</figcaption>
								)}
							</>
						) : (
							<div className={styles.imageSkeleton}>
								Aguardando URL da imagem
							</div>
						)}
					</figure>
				))}
			</div>
		);
	}

	if (component.type === 1) {
		return (
			<div className={styles.actionRow}>
				{(component.components ?? []).map((child, index) => (
					<PreviewComponent key={`${child.type}-${index}`} component={child} />
				))}
			</div>
		);
	}

	if (component.type === 2) {
		const url = (component.url ?? "").trim();
		const label = (
			<>
				{component.emoji?.name && <span>{component.emoji.name}</span>}
				{component.label}
			</>
		);

		if (!isHttpUrl(url)) {
			return (
				<div className={styles.linkButtonPendingWrap}>
					<button
						aria-disabled="true"
						className={styles.linkButtonPending}
						disabled
						type="button"
					>
						{label}
					</button>
					<span className={styles.linkButtonHint}>
						Informe a URL de destino
					</span>
				</div>
			);
		}

		return (
			<a
				className={styles.linkButton}
				href={url}
				rel="noreferrer"
				target="_blank"
			>
				{label}
			</a>
		);
	}

	return (
		<pre className={styles.unknownComponent}>
			{JSON.stringify(component, null, 2)}
		</pre>
	);
}

type DiscordMessagePreviewProps = {
	channelName?: string;
	className?: string;
	components: DiscordComponent[];
	hasMessageContent: boolean;
};

export function DiscordMessagePreview({
	channelName,
	className = "",
	components,
	hasMessageContent,
}: DiscordMessagePreviewProps) {
	return (
		<aside className={`${styles.previewColumn} ${className}`}>
			<div className={styles.previewHeader}>
				<div>
					<h2>Prévia da mensagem</h2>
				</div>
				<span className={styles.liveBadge}>
					<span /> Ao vivo
				</span>
			</div>

			<div className={styles.discordWindow}>
				<div className={styles.channelBar}>
					<span className={styles.hash}>#</span>
					<span>{channelName ?? "seu-canal"}</span>
					<span className={styles.channelMeta}>· Mensagem Components V2</span>
				</div>
				<div className={styles.message}>
					<div className={styles.avatar}>D</div>
					<div className={styles.messageBody}>
						<div className={styles.authorLine}>
							<strong>Seu bot</strong>
							<span className={styles.botTag}>APP</span>
							<time>agora</time>
						</div>
						{hasMessageContent ? (
							components.map((component, index) => (
								<PreviewComponent
									component={component}
									key={`${component.type}-${index}`}
								/>
							))
						) : (
							<div className={styles.emptyPreview}>
								<span>
									<MessageSquare aria-hidden="true" size={19} />
								</span>
								<p>
									Adicione texto, mídia ou um separador para montar sua
									mensagem.
								</p>
							</div>
						)}
					</div>
				</div>
			</div>

			<div className={styles.infoCard}>
				<span className={styles.infoIcon}>i</span>
				<p>
					A mensagem será enviada no formato visual do Discord. Textos, mídias,
					separadores e botões de link são convertidos automaticamente.
				</p>
			</div>
			<a
				className={styles.docsLink}
				href="https://docs.discord.com/developers/resources/message"
				rel="noreferrer"
				target="_blank"
			>
				Documentação da API de mensagens
				<ExternalLink aria-hidden="true" size={13} />
			</a>
		</aside>
	);
}

"use client";

import {
	ArrowDown,
	ArrowUp,
	BookmarkPlus,
	Eye,
	EyeOff,
	FileText,
	Hash,
	ImagePlus,
	KeyRound,
	Plus,
	Send,
	SeparatorHorizontal,
	Settings2,
	ShieldCheck,
	Trash2,
	X,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { DiscordMessagePreview } from "@/components/organisms/discord-message-preview";
import { MessageStudioHeader } from "@/components/organisms/message-studio-header";
import { MessageStudioLayout } from "@/components/templates/message-studio-layout";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	buildDiscordComponents,
	createInitialBlocks,
	getTextComponentContent,
	isHttpUrl,
	isSavedTemplate,
	MAX_COMPONENTS_IN_CONTAINER,
	MAX_GALLERY_ITEMS,
	MAX_TEXT_LENGTH,
	SAVED_CHANNELS_KEY,
	SAVED_TEMPLATES_KEY,
	THEME_KEY,
} from "@/features/message-studio/model";
import type {
	BuilderBlock,
	SavedChannel,
	SavedTemplate,
	SettingsTab,
	TextBlock,
	Theme,
} from "@/features/message-studio/types";
import styles from "./page.module.css";

export default function Home() {
	const [botToken, setBotToken] = useState("");
	const [tokenDraft, setTokenDraft] = useState("");
	const [showToken, setShowToken] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [settingsTab, setSettingsTab] = useState<SettingsTab>("token");
	const [selectedSavedChannelId, setSelectedSavedChannelId] = useState("");
	const [savedChannels, setSavedChannels] = useState<SavedChannel[]>([]);
	const [channelName, setChannelName] = useState("");
	const [savedChannelDraftId, setSavedChannelDraftId] = useState("");
	const [savedChannelsError, setSavedChannelsError] = useState("");
	const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
	const [templateName, setTemplateName] = useState("");
	const [savedTemplatesError, setSavedTemplatesError] = useState("");
	const [blocks, setBlocks] = useState<BuilderBlock[]>(createInitialBlocks);
	const [accentColor, setAccentColor] = useState("#ffff00");
	const [linkButtonEnabled, setLinkButtonEnabled] = useState(false);
	const [linkButtonLabel, setLinkButtonLabel] = useState("Baixar");
	const [linkButtonUrl, setLinkButtonUrl] = useState("");
	const [linkButtonEmoji, setLinkButtonEmoji] = useState("");
	const [status, setStatus] = useState("");
	const [statusKind, setStatusKind] = useState<"success" | "error" | "">("");
	const [busy, setBusy] = useState(false);
	const [theme, setTheme] = useState<Theme>("light");
	const effectiveChannelId = selectedSavedChannelId;
	const selectedChannel = savedChannels.find(
		(channel) => channel.id === effectiveChannelId,
	);

	const textBlocks = blocks.filter(
		(block): block is TextBlock => block.type === "text",
	);
	const hasMessageText = textBlocks.some(
		(block) => block.title.trim() || block.content.trim(),
	);
	const hasMessageContent =
		hasMessageText ||
		blocks.some(
			(block) =>
				block.type === "gallery" &&
				block.images.some((image) => image.url.trim()),
		);
	const hasOversizedBlock = textBlocks.some(
		(block) => getTextComponentContent(block).length > MAX_TEXT_LENGTH,
	);
	const invalidImage = blocks.some(
		(block) =>
			block.type === "gallery" &&
			(block.images.length === 0 ||
				block.images.length > MAX_GALLERY_ITEMS ||
				block.images.some(
					(image) =>
						!isHttpUrl(image.url.trim()) || image.description.length > 1024,
				)),
	);
	const invalidLinkButton =
		linkButtonEnabled &&
		(!linkButtonLabel.trim() ||
			linkButtonLabel.trim().length > 80 ||
			!isHttpUrl(linkButtonUrl.trim()) ||
			linkButtonEmoji.trim().length > 100);
	const builderError = hasOversizedBlock
		? "Cada bloco de texto pode ter até 4.000 caracteres."
		: invalidImage
			? "Preencha cada imagem com uma URL HTTP/HTTPS válida e uma descrição de até 1.024 caracteres."
			: !hasMessageContent
				? "Adicione texto ou uma imagem à mensagem antes de enviar."
				: blocks.length > MAX_COMPONENTS_IN_CONTAINER
					? "O contêiner permite até 10 blocos."
					: invalidLinkButton
						? "Informe um rótulo e uma URL HTTP/HTTPS válidos para o botão."
						: "";
	const components = buildDiscordComponents(blocks, accentColor, {
		enabled: linkButtonEnabled,
		label: linkButtonLabel,
		url: linkButtonUrl,
		emoji: linkButtonEmoji,
	});

	useEffect(() => {
		try {
			const storedTheme = window.localStorage.getItem(THEME_KEY);
			if (storedTheme === "light" || storedTheme === "dark") {
				// Restore browser-only state after hydration to keep server and client markup aligned.
				// eslint-disable-next-line react-hooks/set-state-in-effect
				setTheme(storedTheme);
				document.documentElement.dataset.theme = storedTheme;
			}
		} catch (error) {
			console.error("Não foi possível carregar a preferência de tema.", error);
		}

		try {
			const storedChannels = window.localStorage.getItem(SAVED_CHANNELS_KEY);
			if (storedChannels) {
				const parsed: unknown = JSON.parse(storedChannels);
				if (Array.isArray(parsed)) {
					// Read browser-only state after hydration to keep server and client markup aligned.
					setSavedChannels(
						parsed.filter(
							(channel): channel is SavedChannel =>
								typeof channel === "object" &&
								channel !== null &&
								"id" in channel &&
								typeof channel.id === "string" &&
								/^\d{17,20}$/.test(channel.id) &&
								"name" in channel &&
								typeof channel.name === "string" &&
								channel.name.trim().length > 0,
						),
					);
				}
			}
		} catch {
			setSavedChannelsError(
				"Não foi possível carregar os canais salvos neste navegador.",
			);
		}
		try {
			const storedTemplates = window.localStorage.getItem(SAVED_TEMPLATES_KEY);
			if (storedTemplates) {
				const parsed: unknown = JSON.parse(storedTemplates);
				if (Array.isArray(parsed)) {
					// Load browser-only templates after hydration to keep server and client markup aligned.
					setSavedTemplates(parsed.filter(isSavedTemplate));
				}
			}
		} catch {
			setSavedTemplatesError(
				"Não foi possível carregar os templates salvos neste navegador.",
			);
		}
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

	function saveChannel() {
		const id = savedChannelDraftId.trim();
		const name = channelName.trim();
		if (!/^\d{17,20}$/.test(id) || !name) return;

		const nextChannels = [
			{ id, name },
			...savedChannels.filter((channel) => channel.id !== id),
		];
		try {
			window.localStorage.setItem(
				SAVED_CHANNELS_KEY,
				JSON.stringify(nextChannels),
			);
			setSavedChannels(nextChannels);
			setChannelName("");
			setSavedChannelDraftId("");
			setSavedChannelsError("");
		} catch {
			setSavedChannelsError(
				"Não foi possível salvar. Verifique o espaço disponível no navegador.",
			);
		}
	}

	function openSettings(tab: "token" | "channels" | "templates") {
		setSettingsTab(tab);
		setTokenDraft(botToken);
		setShowToken(false);
		setSettingsOpen(true);
	}

	function saveTemplate() {
		const name = templateName.trim();
		if (!name) return;
		const existing = savedTemplates.find(
			(template) =>
				template.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
		);
		const template: SavedTemplate = {
			id: existing?.id ?? crypto.randomUUID(),
			name,
			blocks,
			accentColor,
			linkButtonEnabled,
			linkButtonLabel,
			linkButtonUrl,
			linkButtonEmoji,
		};
		const nextTemplates = [
			template,
			...savedTemplates.filter((item) => item.id !== template.id),
		];
		try {
			window.localStorage.setItem(
				SAVED_TEMPLATES_KEY,
				JSON.stringify(nextTemplates),
			);
			setSavedTemplates(nextTemplates);
			setTemplateName("");
			setSavedTemplatesError("");
		} catch {
			setSavedTemplatesError(
				"Não foi possível salvar. Verifique o espaço disponível no navegador.",
			);
		}
	}

	function applyTemplate(template: SavedTemplate) {
		setBlocks(
			template.blocks.map((block): BuilderBlock => {
				const id = crypto.randomUUID();
				return block.type === "gallery"
					? {
							...block,
							id,
							images: block.images.map((image) => ({
								...image,
								id: crypto.randomUUID(),
							})),
						}
					: { ...block, id };
			}),
		);
		setAccentColor(template.accentColor);
		setLinkButtonEnabled(template.linkButtonEnabled);
		setLinkButtonLabel(template.linkButtonLabel);
		setLinkButtonUrl(template.linkButtonUrl);
		setLinkButtonEmoji(template.linkButtonEmoji);
		setStatus("");
		setStatusKind("");
		setSettingsOpen(false);
	}

	function removeSavedTemplate(id: string) {
		const nextTemplates = savedTemplates.filter(
			(template) => template.id !== id,
		);
		try {
			window.localStorage.setItem(
				SAVED_TEMPLATES_KEY,
				JSON.stringify(nextTemplates),
			);
			setSavedTemplates(nextTemplates);
			setSavedTemplatesError("");
		} catch {
			setSavedTemplatesError(
				"Não foi possível atualizar a lista de templates salvos.",
			);
		}
	}

	function saveToken() {
		setBotToken(tokenDraft.trim());
		setSettingsOpen(false);
		setStatus("");
		setStatusKind("");
	}

	function removeSavedChannel(id: string) {
		const nextChannels = savedChannels.filter((channel) => channel.id !== id);
		try {
			window.localStorage.setItem(
				SAVED_CHANNELS_KEY,
				JSON.stringify(nextChannels),
			);
			setSavedChannels(nextChannels);
			if (selectedSavedChannelId === id) {
				setSelectedSavedChannelId("");
			}
			setSavedChannelsError("");
		} catch {
			setSavedChannelsError(
				"Não foi possível atualizar a lista de canais salvos.",
			);
		}
	}

	async function sendMessage(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setStatus("");
		setStatusKind("");

		if (!botToken.trim()) {
			setStatus("Informe o token do bot que deseja usar.");
			setStatusKind("error");
			return;
		}
		if (!/^\d{17,20}$/.test(effectiveChannelId)) {
			setStatus("Selecione um canal salvo válido antes de enviar.");
			setStatusKind("error");
			return;
		}
		if (builderError) {
			setStatus(builderError);
			setStatusKind("error");
			return;
		}

		setBusy(true);
		try {
			const response = await fetch("/api/messages", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					botToken: botToken.trim(),
					channelId: effectiveChannelId,
					payload: { flags: 32768, components },
				}),
			});
			const data = (await response.json()) as {
				id?: string;
				error?: string;
			};
			if (!response.ok)
				throw new Error(data.error ?? "O Discord recusou a mensagem.");
			setStatus(
				`Mensagem enviada com sucesso${data.id ? ` · ID ${data.id}` : ""}.`,
			);
			setStatusKind("success");
		} catch (error) {
			setStatus(
				error instanceof Error
					? error.message
					: "Não foi possível enviar a mensagem.",
			);
			setStatusKind("error");
		} finally {
			setBusy(false);
		}
	}

	function updateTextBlock(
		id: string,
		field: "title" | "content",
		value: string,
	) {
		setBlocks((current) =>
			current.map((block) =>
				block.id === id && block.type === "text"
					? { ...block, [field]: value }
					: block,
			),
		);
		setStatus("");
	}

	function addTextBlock() {
		if (blocks.length >= MAX_COMPONENTS_IN_CONTAINER) return;
		setBlocks((current) => [
			...current,
			{ id: crypto.randomUUID(), type: "text", title: "", content: "" },
		]);
	}

	function addDivider() {
		if (blocks.length >= MAX_COMPONENTS_IN_CONTAINER) return;
		setBlocks((current) => [
			...current,
			{ id: crypto.randomUUID(), type: "divider" },
		]);
	}

	function addGallery() {
		if (blocks.length >= MAX_COMPONENTS_IN_CONTAINER) return;
		setBlocks((current) => [
			...current,
			{
				id: crypto.randomUUID(),
				type: "gallery",
				images: [{ id: crypto.randomUUID(), url: "", description: "" }],
			},
		]);
	}

	function updateGalleryImage(
		blockId: string,
		imageId: string,
		field: "url" | "description",
		value: string,
	) {
		setBlocks((current) =>
			current.map((block) =>
				block.id === blockId && block.type === "gallery"
					? {
							...block,
							images: block.images.map((image) =>
								image.id === imageId ? { ...image, [field]: value } : image,
							),
						}
					: block,
			),
		);
		setStatus("");
	}

	function addGalleryImage(blockId: string) {
		setBlocks((current) =>
			current.map((block) =>
				block.id === blockId &&
				block.type === "gallery" &&
				block.images.length < MAX_GALLERY_ITEMS
					? {
							...block,
							images: [
								...block.images,
								{ id: crypto.randomUUID(), url: "", description: "" },
							],
						}
					: block,
			),
		);
	}

	function removeGalleryImage(blockId: string, imageId: string) {
		setBlocks((current) =>
			current.map((block) =>
				block.id === blockId && block.type === "gallery"
					? {
							...block,
							images: block.images.filter((image) => image.id !== imageId),
						}
					: block,
			),
		);
		setStatus("");
	}

	function removeBlock(id: string) {
		setBlocks((current) => current.filter((block) => block.id !== id));
		setStatus("");
	}

	function moveBlock(index: number, direction: -1 | 1) {
		setBlocks((current) => {
			const target = index + direction;
			if (target < 0 || target >= current.length) return current;
			const reordered = [...current];
			[reordered[index], reordered[target]] = [
				reordered[target],
				reordered[index],
			];
			return reordered;
		});
	}

	return (
		<MessageStudioLayout
			header={
				<MessageStudioHeader
					hasBotToken={Boolean(botToken)}
					onOpenSettings={() => openSettings("token")}
					onToggleTheme={toggleTheme}
					theme={theme}
				/>
			}
		>
			<div className={styles.workspace}>
				<section className={styles.editorColumn}>
					<div className={styles.pageIntro}>
						<span className={styles.eyebrow}>Compositor visual</span>
						<h1>Monte. Revise. Envie.</h1>
						<p>Crie mensagens e envie direto para um canal.</p>
					</div>

					<form className={styles.editorCard} onSubmit={sendMessage}>
						<div className={styles.cardHeading}>
							<div>
								<span className={styles.step}>01</span>
								<h2>Destino</h2>
							</div>
						</div>
						<label className={styles.label} htmlFor="saved-channel-select">
							Canal de destino
						</label>
						<div className={styles.destinationTools}>
							<select
								aria-label="Selecionar canal salvo"
								className={styles.input}
								disabled={savedChannels.length === 0}
								id="saved-channel-select"
								onChange={(event) =>
									setSelectedSavedChannelId(event.target.value)
								}
								value={selectedSavedChannelId}
							>
								<option value="">
									{savedChannels.length > 0
										? "Escolher um canal salvo…"
										: "Nenhum canal salvo"}
								</option>
								{savedChannels.map((channel) => (
									<option key={channel.id} value={channel.id}>
										{channel.name} · {channel.id}
									</option>
								))}
							</select>
							{selectedSavedChannelId && (
								<Button
									aria-label="Remover seleção do canal"
									onClick={() => setSelectedSavedChannelId("")}
									size="icon"
									title="Remover seleção"
									type="button"
									variant="ghost"
								>
									<X aria-hidden="true" size={16} />
								</Button>
							)}
							<Button
								className={styles.manageChannelsButton}
								onClick={() => openSettings("channels")}
								type="button"
								variant="outline"
							>
								<Settings2 aria-hidden="true" size={14} />
								Gerenciar canais
							</Button>
						</div>
						{savedChannelsError && (
							<p aria-live="polite" className={styles.errorMessage}>
								{savedChannelsError}
							</p>
						)}
						<p className={styles.helper}>
							O bot precisa estar no servidor e ter permissão para enviar
							mensagens.
						</p>

						<div className={`${styles.cardHeading} ${styles.payloadHeading}`}>
							<div>
								<span className={styles.step}>02</span>
								<h2>Conteúdo da mensagem</h2>
							</div>
							<div className={styles.contentHeadingActions}>
								<span className={styles.fieldHint}>Components V2</span>
								<Button
									onClick={() => openSettings("templates")}
									size="small"
									type="button"
									variant="outline"
								>
									<FileText aria-hidden="true" size={14} />
									Templates
								</Button>
							</div>
						</div>
						<p className={styles.helper}>
							Combine textos, separadores, mídias e botões com
							link.
						</p>

						<div className={styles.accentPicker}>
							<label className={styles.label} htmlFor="accent-color">
								Cor de destaque
							</label>
							<div className={styles.colorControl}>
								<input
									aria-label="Escolher cor de destaque"
									className={styles.colorInput}
									id="accent-color"
									onChange={(event) => setAccentColor(event.target.value)}
									type="color"
									value={accentColor}
								/>
								<span>{accentColor.toUpperCase()}</span>
							</div>
						</div>

						<div className={styles.blockList}>
							{blocks.map((block, index) => (
								<article className={styles.builderBlock} key={block.id}>
									<div className={styles.blockHeader}>
										<div className={styles.blockTitle}>
											<span className={styles.blockNumber}>
												{String(index + 1).padStart(2, "0")}
											</span>
											<strong>
												{block.type === "divider"
													? "Separador"
													: block.type === "gallery"
														? "Galeria de imagens"
														: block.title.trim() || "Bloco de texto"}
											</strong>
										</div>
										<div className={styles.blockActions}>
											<button
												aria-label={`Mover bloco ${index + 1} para cima`}
												className={styles.iconButton}
												disabled={index === 0}
												onClick={() => moveBlock(index, -1)}
												type="button"
											>
												<ArrowUp aria-hidden="true" size={14} />
											</button>
											<button
												aria-label={`Mover bloco ${index + 1} para baixo`}
												className={styles.iconButton}
												disabled={index === blocks.length - 1}
												onClick={() => moveBlock(index, 1)}
												type="button"
											>
												<ArrowDown aria-hidden="true" size={14} />
											</button>
											<button
												aria-label={`Remover bloco ${index + 1}`}
												className={`${styles.iconButton} ${styles.removeButton}`}
												onClick={() => removeBlock(block.id)}
												type="button"
											>
												<Trash2 aria-hidden="true" size={14} />
											</button>
										</div>
									</div>
									{block.type === "divider" ? (
										<p className={styles.dividerDescription}>
											Uma linha visual separa o conteúdo acima do próximo bloco.
										</p>
									) : block.type === "gallery" ? (
										<div className={styles.blockFields}>
											{block.images.map((image, imageIndex) => (
												<div className={styles.galleryFields} key={image.id}>
													<div className={styles.galleryFieldHeading}>
														<strong>Imagem {imageIndex + 1}</strong>
														<button
															aria-label={`Remover imagem ${imageIndex + 1}`}
															className={`${styles.iconButton} ${styles.removeButton}`}
															onClick={() =>
																removeGalleryImage(block.id, image.id)
															}
															type="button"
														>
															<Trash2 aria-hidden="true" size={14} />
														</button>
													</div>
													<label
														className={styles.label}
														htmlFor={`image-url-${image.id}`}
													>
														URL da imagem
													</label>
													<input
														className={styles.input}
														id={`image-url-${image.id}`}
														onChange={(event) =>
															updateGalleryImage(
																block.id,
																image.id,
																"url",
																event.target.value,
															)
														}
														placeholder="https://exemplo.com/imagem.png"
														type="url"
														value={image.url}
													/>
													<label
														className={styles.label}
														htmlFor={`image-description-${image.id}`}
													>
														Descrição{" "}
														<span className={styles.optional}>(opcional)</span>
													</label>
													<input
														className={styles.input}
														id={`image-description-${image.id}`}
														maxLength={1024}
														onChange={(event) =>
															updateGalleryImage(
																block.id,
																image.id,
																"description",
																event.target.value,
															)
														}
														placeholder="Descreva a imagem"
														value={image.description}
													/>
												</div>
											))}
											<button
												className={styles.addButton}
												disabled={block.images.length >= MAX_GALLERY_ITEMS}
												onClick={() => addGalleryImage(block.id)}
												type="button"
											>
												<Plus aria-hidden="true" size={14} /> Adicionar imagem
											</button>
										</div>
									) : (
										<div className={styles.blockFields}>
											<label
												className={styles.label}
												htmlFor={`title-${block.id}`}
											>
												Título{" "}
												<span className={styles.optional}>(opcional)</span>
											</label>
											<input
												className={styles.input}
												id={`title-${block.id}`}
												maxLength={100}
												onChange={(event) =>
													updateTextBlock(block.id, "title", event.target.value)
												}
												placeholder="Ex.: Regras da comunidade"
												value={block.title}
											/>
											<label
												className={styles.label}
												htmlFor={`content-${block.id}`}
											>
												Texto
											</label>
											<textarea
												className={styles.contentInput}
												id={`content-${block.id}`}
												onChange={(event) =>
													updateTextBlock(
														block.id,
														"content",
														event.target.value,
													)
												}
												placeholder="Escreva o conteúdo desta seção..."
												value={block.content}
											/>
											<div className={styles.characterCount}>
												{getTextComponentContent(block).length.toLocaleString(
													"pt-BR",
												)}{" "}
												/ {MAX_TEXT_LENGTH} caracteres
											</div>
										</div>
									)}
								</article>
							))}
						</div>

						<div className={styles.addBlockActions}>
							<button
								className={styles.addButton}
								disabled={blocks.length >= MAX_COMPONENTS_IN_CONTAINER}
								onClick={addTextBlock}
								type="button"
							>
								<FileText aria-hidden="true" size={14} /> Adicionar texto
							</button>
							<button
								className={styles.addButton}
								disabled={blocks.length >= MAX_COMPONENTS_IN_CONTAINER}
								onClick={addDivider}
								type="button"
							>
								<SeparatorHorizontal aria-hidden="true" size={14} /> Adicionar
								separador
							</button>
							<button
								className={styles.addButton}
								disabled={blocks.length >= MAX_COMPONENTS_IN_CONTAINER}
								onClick={addGallery}
								type="button"
							>
								<ImagePlus aria-hidden="true" size={14} /> Adicionar mídia
							</button>
						</div>
						<section className={styles.linkButtonEditor}>
							<label
								className={styles.toggleLabel}
								htmlFor="link-button-enabled"
							>
								<input
									checked={linkButtonEnabled}
									id="link-button-enabled"
									onChange={(event) =>
										setLinkButtonEnabled(event.target.checked)
									}
									type="checkbox"
								/>
								<span>Adicionar botão que abre um link</span>
							</label>
							{linkButtonEnabled && (
								<div className={styles.linkButtonFields}>
									<label className={styles.label} htmlFor="link-button-label">
										Texto do botão
									</label>
									<input
										className={styles.input}
										id="link-button-label"
										maxLength={80}
										onChange={(event) => setLinkButtonLabel(event.target.value)}
										placeholder="Ex.: Baixar arquivo"
										value={linkButtonLabel}
									/>
									<label className={styles.label} htmlFor="link-button-url">
										URL de destino
									</label>
									<input
										className={styles.input}
										id="link-button-url"
										onChange={(event) => setLinkButtonUrl(event.target.value)}
										placeholder="https://exemplo.com/arquivo"
										type="url"
										value={linkButtonUrl}
									/>
									<label className={styles.label} htmlFor="link-button-emoji">
										Emoji <span className={styles.optional}>(opcional)</span>
									</label>
									<input
										className={styles.input}
										id="link-button-emoji"
										maxLength={100}
										onChange={(event) => setLinkButtonEmoji(event.target.value)}
										placeholder="🔗"
										value={linkButtonEmoji}
									/>
								</div>
							)}
						</section>
						<div className={styles.editorFooter}>
							<span className={builderError ? styles.invalid : styles.valid}>
								<span />
								{builderError || `${blocks.length} blocos de conteúdo`}
							</span>
							<span>Prévia ao vivo</span>
						</div>
						{status && (
							<p
								aria-live="polite"
								className={
									statusKind === "error"
										? styles.errorMessage
										: styles.successMessage
								}
							>
								{status}
							</p>
						)}
						<button
							className={styles.primaryButton}
							disabled={busy || Boolean(builderError)}
							type="submit"
						>
							{busy ? "Enviando…" : "Enviar mensagem"}
							<Send aria-hidden="true" size={16} />
						</button>
					</form>
					<p className={styles.securityNote}>
						O token é configurado nas opções e permanece somente nesta sessão do
						navegador.
					</p>
				</section>

				<DiscordMessagePreview
					channelName={selectedChannel?.name}
					components={components}
					hasMessageContent={hasMessageContent}
				/>
			</div>
			<Dialog
				onOpenChange={(open) => {
					setSettingsOpen(open);
					if (!open) setShowToken(false);
				}}
				open={settingsOpen}
			>
				<DialogContent aria-describedby="settings-description">
					<div className={styles.settingsHeader}>
						<span className={styles.settingsIcon}>
							<Settings2 aria-hidden="true" size={18} />
						</span>
						<div>
							<DialogTitle className={styles.settingsTitle}>
								Configurações
							</DialogTitle>
							<DialogDescription
								className={styles.settingsDescription}
								id="settings-description"
							>
								Configure seu bot, seus canais e os templates de mensagem.
							</DialogDescription>
						</div>
					</div>
					<fieldset
						aria-label="Seções de configuração"
						className={styles.settingsTabs}
					>
						<Button
							aria-pressed={settingsTab === "token"}
							onClick={() => setSettingsTab("token")}
							type="button"
							variant={settingsTab === "token" ? "default" : "ghost"}
						>
							<KeyRound aria-hidden="true" size={14} />
							Token do bot
						</Button>
						<Button
							aria-pressed={settingsTab === "channels"}
							onClick={() => setSettingsTab("channels")}
							type="button"
							variant={settingsTab === "channels" ? "default" : "ghost"}
						>
							<Hash aria-hidden="true" size={14} />
							Canais salvos
						</Button>
						<Button
							aria-pressed={settingsTab === "templates"}
							onClick={() => setSettingsTab("templates")}
							type="button"
							variant={settingsTab === "templates" ? "default" : "ghost"}
						>
							<BookmarkPlus aria-hidden="true" size={14} />
							Templates
						</Button>
					</fieldset>

					{settingsTab === "token" ? (
						<section aria-label="Configuração do token">
							<label className={styles.label} htmlFor="bot-token">
								Token do bot
							</label>
							<div className={styles.tokenInputWrap}>
								<input
									autoComplete="off"
									className={styles.input}
									id="bot-token"
									onChange={(event) => setTokenDraft(event.target.value)}
									placeholder="Cole aqui o token do seu bot"
									spellCheck={false}
									type={showToken ? "text" : "password"}
									value={tokenDraft}
								/>
								<Button
									aria-label={showToken ? "Ocultar token" : "Mostrar token"}
									className={styles.revealTokenButton}
									onClick={() => setShowToken((visible) => !visible)}
									size="icon"
									type="button"
									variant="ghost"
								>
									{showToken ? (
										<EyeOff aria-hidden="true" size={16} />
									) : (
										<Eye aria-hidden="true" size={16} />
									)}
								</Button>
							</div>
							<div className={styles.tokenNotice}>
								<ShieldCheck aria-hidden="true" size={17} />
								<p>
									O token não é salvo no navegador, mas é enviado ao servidor
									deste site para encaminhar mensagens. Use somente se confiar
									em quem o hospeda.
								</p>
							</div>
							<div className={styles.dialogActions}>
								{botToken && (
									<Button
										onClick={() => {
											setBotToken("");
											setTokenDraft("");
											setSettingsOpen(false);
										}}
										type="button"
										variant="destructive"
									>
										Remover token
									</Button>
								)}
								<Button
									disabled={!tokenDraft.trim()}
									onClick={saveToken}
									type="button"
								>
									Salvar token nesta sessão
								</Button>
							</div>
						</section>
					) : settingsTab === "channels" ? (
						<section aria-label="Gerenciamento dos canais salvos">
							<form
								className={styles.addSavedChannelForm}
								onSubmit={(event) => {
									event.preventDefault();
									saveChannel();
								}}
							>
								<div className={styles.channelFormGrid}>
									<div>
										<label
											className={styles.label}
											htmlFor="saved-channel-name"
										>
											Nome para identificar
										</label>
										<input
											autoComplete="off"
											className={styles.input}
											id="saved-channel-name"
											maxLength={60}
											onChange={(event) => setChannelName(event.target.value)}
											placeholder="Ex.: Anúncios"
											value={channelName}
										/>
									</div>
									<div>
										<label className={styles.label} htmlFor="saved-channel-id">
											ID do canal
										</label>
										<input
											autoComplete="off"
											className={styles.input}
											id="saved-channel-id"
											inputMode="numeric"
											onChange={(event) =>
												setSavedChannelDraftId(event.target.value.trim())
											}
											placeholder="123456789012345678"
											value={savedChannelDraftId}
										/>
									</div>
								</div>
								<Button
									className={styles.saveChannelButton}
									disabled={
										!/^\d{17,20}$/.test(savedChannelDraftId) ||
										!channelName.trim()
									}
									type="submit"
									variant="outline"
								>
									<Plus aria-hidden="true" size={15} />
									Salvar canal
								</Button>
								{savedChannelsError && (
									<p aria-live="polite" className={styles.errorMessage}>
										{savedChannelsError}
									</p>
								)}
							</form>
							<div className={styles.savedChannelsHeading}>
								<h3>Canais disponíveis</h3>
								<span>{savedChannels.length}</span>
							</div>
							{savedChannels.length > 0 ? (
								<ul className={styles.savedChannelList}>
									{savedChannels.map((channel) => (
										<li className={styles.savedChannelItem} key={channel.id}>
											<button
												className={styles.savedChannelSelect}
												onClick={() => {
													setSelectedSavedChannelId(channel.id);
													setSettingsOpen(false);
												}}
												type="button"
											>
												<Hash aria-hidden="true" size={15} />
												<span>
													<strong>{channel.name}</strong>
													<small>{channel.id}</small>
												</span>
											</button>
											<Button
												aria-label={`Remover canal ${channel.name}`}
												onClick={() => removeSavedChannel(channel.id)}
												size="icon"
												type="button"
												variant="ghost"
											>
												<Trash2 aria-hidden="true" size={15} />
											</Button>
										</li>
									))}
								</ul>
							) : (
								<div className={styles.emptySavedChannels}>
									<Hash aria-hidden="true" size={19} />
									<p>
										Nenhum canal salvo. Informe um nome e um ID acima para
										adicionar.
									</p>
								</div>
							)}
							<p className={styles.settingsFootnote}>
								A lista fica salva somente neste navegador.
							</p>
						</section>
					) : (
						<section aria-label="Gerenciamento de templates">
							<form
								className={styles.addSavedChannelForm}
								onSubmit={(event) => {
									event.preventDefault();
									saveTemplate();
								}}
							>
								<label className={styles.label} htmlFor="template-name">
									Nome do template
								</label>
								<input
									autoComplete="off"
									className={styles.input}
									id="template-name"
									maxLength={60}
									onChange={(event) => setTemplateName(event.target.value)}
									placeholder="Ex.: Aviso de manutenção"
									value={templateName}
								/>
								<Button
									className={styles.saveChannelButton}
									disabled={!templateName.trim()}
									type="submit"
									variant="outline"
								>
									<BookmarkPlus aria-hidden="true" size={15} />
									Salvar conteúdo atual
								</Button>
								{savedTemplatesError && (
									<p aria-live="polite" className={styles.errorMessage}>
										{savedTemplatesError}
									</p>
								)}
							</form>
							<p className={styles.settingsFootnote}>
								Templates guardam textos, imagens, cor e botão de link, mas não
								o canal nem o token. Usar um template substitui o conteúdo
								atual.
							</p>
							<div className={styles.savedChannelsHeading}>
								<h3>Seus templates</h3>
								<span>{savedTemplates.length}</span>
							</div>
							{savedTemplates.length > 0 ? (
								<ul className={styles.savedChannelList}>
									{savedTemplates.map((template) => (
										<li className={styles.savedChannelItem} key={template.id}>
											<div className={styles.savedTemplateInfo}>
												<FileText aria-hidden="true" size={15} />
												<span>
													<strong>{template.name}</strong>
													<small>
														{template.blocks.length} blocos de conteúdo
													</small>
												</span>
											</div>
											<div className={styles.savedTemplateActions}>
												<Button
													onClick={() => applyTemplate(template)}
													size="small"
													type="button"
												>
													Usar
												</Button>
												<Button
													aria-label={`Remover template ${template.name}`}
													onClick={() => removeSavedTemplate(template.id)}
													size="icon"
													type="button"
													variant="ghost"
												>
													<Trash2 aria-hidden="true" size={15} />
												</Button>
											</div>
										</li>
									))}
								</ul>
							) : (
								<div className={styles.emptySavedChannels}>
									<FileText aria-hidden="true" size={19} />
									<p>
										Você ainda não salvou templates. Dê um nome acima para
										guardar o conteúdo que está editando.
									</p>
								</div>
							)}
							<p className={styles.settingsFootnote}>
								Templates ficam salvos somente neste navegador.
							</p>
						</section>
					)}
				</DialogContent>
			</Dialog>
		</MessageStudioLayout>
	);
}

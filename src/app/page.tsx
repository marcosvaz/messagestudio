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
import {
	type FormEvent,
	type KeyboardEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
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

const SETTINGS_TABS: SettingsTab[] = ["token", "channels", "templates"];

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
	const [hexDraft, setHexDraft] = useState("#FFFF00");
	const [hexError, setHexError] = useState("");
	const [linkButtonEnabled, setLinkButtonEnabled] = useState(false);
	const [linkButtonLabel, setLinkButtonLabel] = useState("Baixar");
	const [linkButtonUrl, setLinkButtonUrl] = useState("");
	const [linkButtonEmoji, setLinkButtonEmoji] = useState("");
	const [status, setStatus] = useState("");
	const [statusKind, setStatusKind] = useState<"success" | "error" | "">("");
	const [busy, setBusy] = useState(false);
	const [theme, setTheme] = useState<Theme>("light");
	// UX-04: Toast Desfazer
	type UndoToast = { id: string; label: string; block: BuilderBlock; index: number };
	const [undoToasts, setUndoToasts] = useState<UndoToast[]>([]);
	const toastTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
	// UX-08: alternância mobile
	const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
	// UX-11: pluralização do contador de blocos
	const blockCountLabel = blocks.length === 1 ? "1 bloco de conteúdo" : `${blocks.length} blocos de conteúdo`;
	// UX-03: só oferece exemplo quando o primeiro bloco de texto está vazio
	const firstBlock = blocks[0];
	const canFillExample =
		firstBlock?.type === "text" &&
		!firstBlock.title.trim() &&
		!firstBlock.content.trim();
	const linkButtonUrlValid = isHttpUrl(linkButtonUrl.trim());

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
	// UX-11: microcopy erro de galeria separado
	const builderError = hasOversizedBlock
		? "Cada bloco de texto pode ter até 4.000 caracteres."
		: invalidImage
			? "Preencha cada imagem com uma URL HTTP/HTTPS válida."
			: !hasMessageContent
				? "Adicione texto ou uma imagem à mensagem antes de enviar."
				: blocks.length > MAX_COMPONENTS_IN_CONTAINER
					? "O contêiner permite até 10 blocos."
					: invalidLinkButton
						? "Informe um rótulo e uma URL HTTP/HTTPS válidos para o botão."
						: "";
	const components = buildDiscordComponents(blocks, accentColor, {
		enabled: linkButtonEnabled && blocks.length > 0,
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

	useEffect(() => {
		if (blocks.length === 0 && linkButtonEnabled) {
			// A link button needs at least one content block.
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setLinkButtonEnabled(false);
		}
	}, [blocks.length, linkButtonEnabled]);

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
		setHexDraft(template.accentColor.toUpperCase());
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
		const idx = blocks.findIndex((b) => b.id === id);
		if (idx === -1) return;
		const block = blocks[idx];
		// UX-04: toast apenas para blocos com conteúdo ou não-separador vazio
		const hasContent =
			block.type === "text"
				? block.title.trim() || block.content.trim()
				: block.type === "gallery"
					? block.images.some(
							(img) => img.url.trim() || img.description.trim(),
						)
					: false; // separador vazio: sem toast
		if (hasContent || block.type === "gallery") {
			const toastId = crypto.randomUUID();
			const label =
				block.type === "text" && block.title.trim()
					? block.title.trim()
					: block.type === "text"
						? "Bloco de texto"
						: "Galeria de imagens";
			const timer = setTimeout(() => {
				setUndoToasts((prev) => prev.filter((t) => t.id !== toastId));
				toastTimers.current.delete(toastId);
			}, 6000);
			toastTimers.current.set(toastId, timer);
			setUndoToasts((prev) => [
				...prev,
				{ id: toastId, label, block, index: idx },
			]);
		}
		setBlocks((current) => current.filter((b) => b.id !== id));
		setStatus("");
	}

	const undoRemove = useCallback((toast: { id: string; block: BuilderBlock; index: number }) => {
		clearTimeout(toastTimers.current.get(toast.id));
		toastTimers.current.delete(toast.id);
		setUndoToasts((prev) => prev.filter((t) => t.id !== toast.id));
		setBlocks((current) => {
			const next = [...current];
			next.splice(toast.index, 0, toast.block);
			return next;
		});
	}, []);

	const dismissToast = useCallback((toastId: string) => {
		clearTimeout(toastTimers.current.get(toastId));
		toastTimers.current.delete(toastId);
		setUndoToasts((prev) => prev.filter((t) => t.id !== toastId));
	}, []);

	const pauseToast = useCallback((toastId: string) => {
		const timer = toastTimers.current.get(toastId);
		if (timer) {
			clearTimeout(timer);
			toastTimers.current.delete(toastId);
		}
	}, []);

	const resumeToast = useCallback((toastId: string) => {
		if (toastTimers.current.has(toastId)) return;
		const timer = setTimeout(() => {
			setUndoToasts((prev) => prev.filter((t) => t.id !== toastId));
			toastTimers.current.delete(toastId);
		}, 6000);
		toastTimers.current.set(toastId, timer);
	}, []);

	function handleSettingsTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
		event.preventDefault();
		const currentIndex = SETTINGS_TABS.indexOf(settingsTab);
		const direction = event.key === "ArrowRight" ? 1 : -1;
		const nextTab =
			SETTINGS_TABS[
				(currentIndex + direction + SETTINGS_TABS.length) % SETTINGS_TABS.length
			];
		setSettingsTab(nextTab);
		document.getElementById(`settings-tab-${nextTab}`)?.focus();
	}

	// UX-03: Preencher exemplo
	function fillExample() {
		setBlocks((current) =>
			current.map((block, i) =>
				i === 0 && block.type === "text" && !block.title.trim() && !block.content.trim()
					? {
							...block,
							title: "Aviso importante",
							content:
								"Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
						}
					: block,
			),
		);
	}

	// UX-05: Campo hexadecimal
	function handleHexChange(raw: string) {
		setHexDraft(raw);
		setHexError("");
		const normalized = raw.startsWith("#") ? raw : `#${raw}`;
		if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
			setAccentColor(normalized.toLowerCase());
		}
	}

	function handleHexBlur() {
		const raw = hexDraft.trim();
		const normalized = raw.startsWith("#") ? raw : `#${raw}`;
		if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
			setHexDraft(normalized.toUpperCase());
			setAccentColor(normalized.toLowerCase());
			setHexError("");
		} else {
			setHexError("Use um código hex válido, como #5865F2");
			setHexDraft(accentColor.toUpperCase());
		}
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
				<div
					aria-label="Alternar entre edição e prévia"
					className={styles.mobileTabBar}
					role="tablist"
				>
					<button
						aria-selected={mobileTab === "editor"}
						className={`${styles.mobileTabBtn} ${mobileTab === "editor" ? styles.mobileTabBtnActive : ""}`}
						onClick={() => setMobileTab("editor")}
						role="tab"
						type="button"
					>
						Editor
					</button>
					<button
						aria-selected={mobileTab === "preview"}
						className={`${styles.mobileTabBtn} ${mobileTab === "preview" ? styles.mobileTabBtnActive : ""}`}
						onClick={() => setMobileTab("preview")}
						role="tab"
						type="button"
					>
						Prévia ao vivo
					</button>
				</div>
				<div className={styles.pageIntro}>
					<h1>Monte e visualize mensagens para Discord</h1>
					<p>Crie mensagens e envie direto para um canal.</p>
				</div>
				<section
					className={`${styles.editorColumn} ${mobileTab === "preview" ? styles.mobileHide : ""}`}
				>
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
								{canFillExample && (
									<Button
										onClick={fillExample}
										size="small"
										type="button"
										variant="ghost"
									>
										Preencher exemplo
									</Button>
								)}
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
							<div className={styles.accentControlWrap}>
								<div className={styles.colorControl}>
									<input
										aria-label="Escolher cor de destaque"
										className={styles.colorInput}
										id="accent-color"
										onChange={(event) => {
											setAccentColor(event.target.value);
											setHexDraft(event.target.value.toUpperCase());
											setHexError("");
										}}
										type="color"
										value={accentColor}
									/>
									<input
										aria-describedby={
											hexError ? "accent-hex-error" : undefined
										}
										aria-invalid={Boolean(hexError)}
										aria-label="Código hexadecimal da cor de destaque"
										className={`${styles.hexInput} ${hexError ? styles.hexInputError : ""}`}
										id="accent-hex"
										maxLength={7}
										onBlur={handleHexBlur}
										onChange={(event) => handleHexChange(event.target.value)}
										spellCheck={false}
										value={hexDraft}
									/>
								</div>
								{hexError && (
									<p className={styles.hexErrorMsg} id="accent-hex-error" role="alert">
										{hexError}
									</p>
								)}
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
														aria-describedby={
															!isHttpUrl(image.url.trim())
																? `image-url-${image.id}-error`
																: undefined
														}
														aria-invalid={!isHttpUrl(image.url.trim())}
														className={`${styles.input} ${!isHttpUrl(image.url.trim()) ? styles.inputError : ""}`}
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
													{!isHttpUrl(image.url.trim()) && (
														<p
															className={styles.fieldError}
															id={`image-url-${image.id}-error`}
														>
															Informe uma URL HTTP/HTTPS válida.
														</p>
													)}
													<label
														className={styles.label}
														htmlFor={`image-description-${image.id}`}
													>
														Descrição{" "}
														<span className={styles.optional}>(opcional)</span>
													</label>
													<input
														aria-describedby={
															image.description.length > 1024
																? `image-description-${image.id}-error`
																: undefined
														}
														aria-invalid={image.description.length > 1024}
														className={`${styles.input} ${image.description.length > 1024 ? styles.inputError : ""}`}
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
													{image.description.length > 1024 && (
														<p
															className={styles.fieldError}
															id={`image-description-${image.id}-error`}
														>
															A descrição deve ter até 1.024 caracteres.
														</p>
													)}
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
												placeholder="Ex.: Aviso importante"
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
												placeholder="Escreva a mensagem que será enviada para o canal..."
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
									aria-describedby={
										blocks.length === 0 ? "link-button-disabled-note" : undefined
									}
									checked={linkButtonEnabled && blocks.length > 0}
									disabled={blocks.length === 0}
									id="link-button-enabled"
									onChange={(event) =>
										setLinkButtonEnabled(event.target.checked)
									}
									type="checkbox"
								/>
								<span>Adicionar botão que abre um link</span>
							</label>
							{blocks.length === 0 && (
								<p
									className={styles.linkButtonDisabledNote}
									id="link-button-disabled-note"
								>
									Adicione ao menos um bloco de conteúdo para incluir um botão.
								</p>
							)}
							{linkButtonEnabled && blocks.length > 0 && (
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
										aria-describedby={
											linkButtonUrlValid
												? undefined
												: "link-button-url-error"
										}
										aria-invalid={!linkButtonUrlValid}
										className={`${styles.input} ${linkButtonUrlValid ? "" : styles.inputError}`}
										id="link-button-url"
										onChange={(event) => setLinkButtonUrl(event.target.value)}
										placeholder="https://exemplo.com/arquivo"
										type="url"
										value={linkButtonUrl}
									/>
									{!linkButtonUrlValid && (
										<p className={styles.fieldError} id="link-button-url-error">
											Informe uma URL HTTP/HTTPS de destino.
										</p>
									)}
									<label className={styles.label} htmlFor="link-button-emoji">
										Emoji <span className={styles.optional}>(opcional)</span>
									</label>
									<input
										className={styles.input}
										id="link-button-emoji"
										maxLength={100}
										onChange={(event) => setLinkButtonEmoji(event.target.value)}
										value={linkButtonEmoji}
									/>
								</div>
							)}
						</section>
						<div className={styles.editorFooter}>
							<span className={builderError ? styles.invalid : styles.valid}>
								<span />
								{builderError || blockCountLabel}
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
							aria-busy={busy}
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
					className={mobileTab === "editor" ? styles.mobileHide : ""}
					components={components}
					hasMessageContent={hasMessageContent}
				/>
			</div>
			<div aria-live="polite" className={styles.toastContainer}>
				{undoToasts.map((toast) => (
					<output
						className={styles.toast}
						key={toast.id}
						onBlur={() => resumeToast(toast.id)}
						onFocus={() => pauseToast(toast.id)}
						onMouseEnter={() => pauseToast(toast.id)}
						onMouseLeave={() => resumeToast(toast.id)}
					>
						<span>Bloco removido.</span>
						<button
							className={styles.toastUndo}
							onClick={() => undoRemove(toast)}
							type="button"
						>
							Desfazer
						</button>
						<button
							aria-label="Fechar aviso"
							className={styles.toastClose}
							onClick={() => dismissToast(toast.id)}
							type="button"
						>
							<X aria-hidden="true" size={14} />
						</button>
					</output>
				))}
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
					<div
						aria-label="Seções de configuração"
						className={styles.settingsTabs}
						onKeyDown={handleSettingsTabKeyDown}
						role="tablist"
					>
						<Button
							aria-controls="settings-panel-token"
							aria-selected={settingsTab === "token"}
							id="settings-tab-token"
							onClick={() => setSettingsTab("token")}
							role="tab"
							tabIndex={settingsTab === "token" ? 0 : -1}
							type="button"
							variant={settingsTab === "token" ? "default" : "ghost"}
						>
							<KeyRound aria-hidden="true" size={14} />
							Token do bot
						</Button>
						<Button
							aria-controls="settings-panel-channels"
							aria-selected={settingsTab === "channels"}
							id="settings-tab-channels"
							onClick={() => setSettingsTab("channels")}
							role="tab"
							tabIndex={settingsTab === "channels" ? 0 : -1}
							type="button"
							variant={settingsTab === "channels" ? "default" : "ghost"}
						>
							<Hash aria-hidden="true" size={14} />
							Canais salvos
						</Button>
						<Button
							aria-controls="settings-panel-templates"
							aria-selected={settingsTab === "templates"}
							id="settings-tab-templates"
							onClick={() => setSettingsTab("templates")}
							role="tab"
							tabIndex={settingsTab === "templates" ? 0 : -1}
							type="button"
							variant={settingsTab === "templates" ? "default" : "ghost"}
						>
							<BookmarkPlus aria-hidden="true" size={14} />
							Templates
						</Button>
					</div>

					{settingsTab === "token" ? (
						<section
							aria-labelledby="settings-tab-token"
							id="settings-panel-token"
							role="tabpanel"
						>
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
						<section
							aria-labelledby="settings-tab-channels"
							id="settings-panel-channels"
							role="tabpanel"
						>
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
						<section
							aria-labelledby="settings-tab-templates"
							id="settings-panel-templates"
							role="tabpanel"
						>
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

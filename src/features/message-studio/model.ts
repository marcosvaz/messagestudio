import type {
	BuilderBlock,
	DiscordComponent,
	SavedTemplate,
	TextBlock,
} from "./types";

export const MAX_COMPONENTS_IN_CONTAINER = 10;
export const MAX_TEXT_LENGTH = 4000;
export const MAX_GALLERY_ITEMS = 10;
export const SAVED_CHANNELS_KEY = "discord-message-studio.saved-channels";
export const SAVED_TEMPLATES_KEY = "discord-message-studio.saved-templates";
export const THEME_KEY = "discord-message-studio.theme";

export const examplePayload = {
	flags: 32768,
	components: [
		{
			type: 17,
			accent_color: 16776960,
			components: [
				{
					type: 10,
					content:
						"### Exemplo\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
				},
			],
		},
	],
};

export function isHttpUrl(value: string) {
	try {
		const url = new URL(value);
		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
}

export function isBuilderBlock(value: unknown): value is BuilderBlock {
	if (typeof value !== "object" || value === null || !("type" in value)) {
		return false;
	}
	if (!("id" in value) || typeof value.id !== "string" || !("type" in value)) {
		return false;
	}
	if (value.type === "divider") return true;
	if (value.type === "text") {
		return (
			"title" in value &&
			typeof value.title === "string" &&
			"content" in value &&
			typeof value.content === "string"
		);
	}
	if (value.type === "gallery") {
		return (
			"images" in value &&
			Array.isArray(value.images) &&
			value.images.every(
				(image) =>
					typeof image === "object" &&
					image !== null &&
					"id" in image &&
					typeof image.id === "string" &&
					"url" in image &&
					typeof image.url === "string" &&
					"description" in image &&
					typeof image.description === "string",
			)
		);
	}
	return false;
}

export function isSavedTemplate(value: unknown): value is SavedTemplate {
	return (
		typeof value === "object" &&
		value !== null &&
		"id" in value &&
		typeof value.id === "string" &&
		"name" in value &&
		typeof value.name === "string" &&
		value.name.trim().length > 0 &&
		"blocks" in value &&
		Array.isArray(value.blocks) &&
		value.blocks.length <= MAX_COMPONENTS_IN_CONTAINER &&
		value.blocks.every(isBuilderBlock) &&
		"accentColor" in value &&
		typeof value.accentColor === "string" &&
		/^#[0-9a-f]{6}$/i.test(value.accentColor) &&
		"linkButtonEnabled" in value &&
		typeof value.linkButtonEnabled === "boolean" &&
		"linkButtonLabel" in value &&
		typeof value.linkButtonLabel === "string" &&
		"linkButtonUrl" in value &&
		typeof value.linkButtonUrl === "string" &&
		"linkButtonEmoji" in value &&
		typeof value.linkButtonEmoji === "string"
	);
}

export function getTextComponentContent(block: TextBlock) {
	return [block.title.trim() ? `### ${block.title.trim()}` : "", block.content]
		.filter(Boolean)
		.join("\n\n");
}

export function createInitialBlocks(): BuilderBlock[] {
	const children = examplePayload.components[0].components;
	return children.map<BuilderBlock>((component, index) => {
		if (component.type === 14) {
			return { id: `example-${index}`, type: "divider" };
		}

		const content = component.content ?? "";
		const heading = content.match(/^### (.+?)(?:\n|$)/);
		return {
			id: `example-${index}`,
			type: "text",
			title: heading?.[1] ?? "",
			content: heading ? content.slice(heading[0].length).trimStart() : content,
		};
	});
}

export function buildDiscordComponents(
	blocks: BuilderBlock[],
	accentColor: string,
	linkButton: {
		enabled: boolean;
		label: string;
		url: string;
		emoji: string;
	},
): DiscordComponent[] {
	return [
		{
			type: 17,
			accent_color: Number.parseInt(accentColor.slice(1), 16),
			components: blocks.flatMap((block): DiscordComponent[] => {
				if (block.type === "divider") {
					return [{ type: 14, divider: true, spacing: 1 }];
				}
				if (block.type === "gallery") {
					return [
						{
							type: 12,
							items: block.images.map((image) => ({
								media: { url: image.url.trim() },
								...(image.description.trim()
									? { description: image.description.trim() }
									: {}),
							})),
						},
					];
				}
				const content = getTextComponentContent(block);
				return content ? [{ type: 10, content }] : [];
			}),
		},
		...(linkButton.enabled
			? [
					{
						type: 1,
						components: [
							{
								type: 2,
								label: linkButton.label.trim(),
								style: 5,
								url: linkButton.url.trim(),
								...(linkButton.emoji.trim()
									? { emoji: { name: linkButton.emoji.trim() } }
									: {}),
							},
						],
					},
				]
			: []),
	];
}

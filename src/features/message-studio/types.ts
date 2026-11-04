export type TextBlock = {
	id: string;
	type: "text";
	title: string;
	content: string;
};

export type DividerBlock = {
	id: string;
	type: "divider";
};

export type GalleryImage = {
	id: string;
	url: string;
	description: string;
};

export type GalleryBlock = {
	id: string;
	type: "gallery";
	images: GalleryImage[];
};

export type SavedChannel = {
	id: string;
	name: string;
};

export type BuilderBlock = TextBlock | DividerBlock | GalleryBlock;

export type SavedTemplate = {
	id: string;
	name: string;
	blocks: BuilderBlock[];
	accentColor: string;
	linkButtonEnabled: boolean;
	linkButtonLabel: string;
	linkButtonUrl: string;
	linkButtonEmoji: string;
};

export type DiscordComponent = {
	type: number;
	content?: string;
	components?: DiscordComponent[];
	accent_color?: number;
	divider?: boolean;
	spacing?: number;
	items?: { media: { url: string }; description?: string }[];
	url?: string;
	label?: string;
	style?: number;
	emoji?: { name: string };
};

export type SettingsTab = "token" | "channels" | "templates";
export type Theme = "light" | "dark";

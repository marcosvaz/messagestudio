import { ImageResponse } from "next/og";

export const alt = "messagestudio — editor visual de mensagens para Discord";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
	return new ImageResponse(
		(
			<div
				style={{
					width: "100%",
					height: "100%",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					background: "#f5f5fa",
					color: "#25263a",
					fontFamily: "Arial, sans-serif",
				}}
			>
				<div
					style={{
						width: 1016,
						height: 446,
						padding: "56px 64px",
						display: "flex",
						flexDirection: "column",
						justifyContent: "space-between",
						border: "1px solid #e2e3ed",
						borderRadius: 28,
						background: "#fff",
					}}
				>
					<div style={{ display: "flex", alignItems: "center", gap: 18 }}>
						<div
							style={{
								width: 64,
								height: 64,
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								borderRadius: 18,
								background: "#5865f2",
							}}
						>
							<svg
								aria-label="Ícone de mensagem"
								role="img"
								width="40"
								height="40"
								viewBox="0 0 64 64"
							>
								<path
									d="M9 17a6 6 0 0 1 6-6h34a6 6 0 0 1 6 6v27a6 6 0 0 1-6 6H29L15 60V49a6 6 0 0 1-6-6z"
									fill="#fff"
								/>
								<circle cx="23" cy="30" r="3" fill="#5865f2" />
								<circle cx="32" cy="30" r="3" fill="#5865f2" />
								<circle cx="41" cy="30" r="3" fill="#5865f2" />
							</svg>
						</div>
						<div style={{ fontSize: 28, fontWeight: 700 }}>messagestudio</div>
					</div>
					<div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
						<div
							style={{
								color: "#5865f2",
								fontSize: 19,
								fontWeight: 700,
								letterSpacing: 3,
								textTransform: "uppercase",
							}}
						>
							Seu editor visual para Discord
						</div>
						<div
							style={{
								maxWidth: 820,
								fontSize: 48,
								fontWeight: 700,
								lineHeight: 1.15,
							}}
						>
							Crie mensagens. Visualize. Envie.
						</div>
					</div>
					<div style={{ color: "#66697d", fontSize: 20 }}>
						Textos, galerias, separadores e botões em um só lugar.
					</div>
				</div>
			</div>
		),
		size,
	);
}

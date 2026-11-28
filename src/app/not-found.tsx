import type { Metadata } from "next";
import { NotFoundScreen } from "@/components/organisms/not-found-screen";

export const metadata: Metadata = {
	title: "Página não encontrada — messagestudio",
	robots: { index: false, follow: false },
};

export default function NotFound() {
	return <NotFoundScreen />;
}

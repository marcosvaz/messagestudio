import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  applicationName: "messagestudio",
  title: "messagestudio",
  description: "Crie, visualize e envie mensagens para canais do Discord.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: "messagestudio",
    description: "Crie, visualize e envie mensagens para canais do Discord.",
    siteName: "messagestudio",
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "messagestudio",
    description: "Crie, visualize e envie mensagens para canais do Discord.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-theme="light" suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {
            '(function(){try{var t=localStorage.getItem("discord-message-studio.theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()'
          }
        </Script>
      </head>
      <body>{children}</body>
    </html>
  );
}

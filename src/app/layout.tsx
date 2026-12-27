import "./styles/globals.css";
import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: "Kishore Balaji — AI & Full-Stack Engineer",
  description:
    "B.Tech AI engineer building production LLM gateways, RAG systems, event-driven Kafka pipelines, and Next.js / FastAPI applications.",
  openGraph: {
    title: "Kishore Balaji — AI & Full-Stack Engineer",
    description:
      "Production GenAI systems, Temporal GNNs, and high-throughput web engineering.",
    type: "website",
    url: "/",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kishore Balaji — AI & Full-Stack Engineer Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kishore Balaji — AI & Full-Stack Engineer",
    description:
      "Production GenAI systems, Temporal GNNs, and high-throughput web engineering.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('portfolio_intro_seen')){document.documentElement.dataset.introSeen='1';}}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

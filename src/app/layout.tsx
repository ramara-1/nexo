import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexo — mostre o que você está se tornando",
  description: "Uma rede para ideias, evolução, ajuda e conquistas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full bg-paper font-sans text-cream">{children}</body>
    </html>
  );
}

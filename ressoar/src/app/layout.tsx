import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ressoar Body Splash — Gestão, Agenda & Loja Online",
  description: "Painel da loja e loja online da Ressoar Body Splash",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return children;
}

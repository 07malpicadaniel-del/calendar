import type { Metadata, Viewport } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Diciembre contigo",
  description: "Un calendario de Adviento para ti.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#102a24" };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-MX"><body>{children}</body></html>;
}

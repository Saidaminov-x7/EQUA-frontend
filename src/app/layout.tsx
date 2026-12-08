import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EQUA — Personal OS",
  description: "Личная система управления целями, знаниями, привычками и проектами.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
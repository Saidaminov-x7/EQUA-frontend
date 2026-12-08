import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EQUA \u2014 Personal OS",
  description: "\u041b\u0438\u0447\u043d\u0430\u044f \u0441\u0438\u0441\u0442\u0435\u043c\u0430 \u0443\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u044f \u0446\u0435\u043b\u044f\u043c\u0438, \u0437\u043d\u0430\u043d\u0438\u044f\u043c\u0438, \u043f\u0440\u0438\u0432\u044b\u0447\u043a\u0430\u043c\u0438 \u0438 \u043f\u0440\u043e\u0435\u043a\u0442\u0430\u043c\u0438.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}

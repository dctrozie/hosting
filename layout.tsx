
import "./globals.css";

export const metadata = {
  title: "VANTREX BOT HOST",
  description: "Discord and Telegram bot manager"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

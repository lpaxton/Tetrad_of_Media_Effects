import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tetrad of Media Effects",
  description:
    "Analyze any technology or medium using Marshall McLuhan's four laws of media: enhancement, obsolescence, retrieval, and reversal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
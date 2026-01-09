import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Football Rotation Manager",
  description: "Manage fair player rotations for football games",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

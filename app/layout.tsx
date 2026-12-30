import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://blue-robins-tag-atlas-kappa.vercel.app"),
  title: {
    default: "Tag Atlas",
    template: "%s | Tag Atlas",
  },
  description: "Store your project write-ups once, find them again by tag",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Tag Atlas",
    title: "Tag Atlas",
    description: "Store your project write-ups once, find them again by tag",
    images: [
      {
        url: "/tag-atlas-opengraph.png",
        width: 1200,
        height: 630,
        alt: "Tag Atlas",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tag Atlas",
    description: "Store your project write-ups once, find them again by tag",
    images: ["/tag-atlas-opengraph.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

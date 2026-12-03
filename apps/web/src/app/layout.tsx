import type { Metadata } from "next";
import "./globals.css";

// Every page shows live, per-user data from the database.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Eldov BidOS", template: "%s · Eldov BidOS" },
  description: "Compliance documents, bids and deadlines for Eldov.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}

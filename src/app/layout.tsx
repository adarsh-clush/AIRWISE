import type { Metadata } from "next";
import { AirwiseProvider } from "@/hooks/use-airwise-state";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIRWISE — Urban Air-Quality Intelligence & Family Protection",
  description:
    "Breathe smarter. Live better. Explainable environmental intelligence, household protection plans, indoor air calculations, and grounded AI assistance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#070d16] text-slate-100 font-sans antialiased">
        <AirwiseProvider>{children}</AirwiseProvider>
      </body>
    </html>
  );
}

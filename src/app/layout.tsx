import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/data-store";
import { isSandboxMode } from "@/lib/sandbox/store";
import { ChristmasLights } from "@/components/ChristmasLights";
import { ChristmasTreeBackdrop } from "@/components/ChristmasTreeBackdrop";
import { Navbar } from "@/components/Navbar";
import { SandboxBanner } from "@/components/SandboxBanner";
import { Snowfall } from "@/components/Snowfall";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NorthPole Santa | Private Group Secret Santa",
  description:
    "Create festive Secret Santa rooms for your church, college, or friend groups with Google login and private match reveals.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#091e16",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const sandboxActive = isSandboxMode();

  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen min-h-dvh flex-col overflow-x-clip antialiased">
        <a
          href="#main-content"
          className="visually-hidden fixed top-3 left-3 z-50 rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-[#091e16] shadow-lg"
        >
          Skip to main content
        </a>

        <Snowfall />

        <ChristmasTreeBackdrop />

        <ChristmasLights />

        {sandboxActive && <SandboxBanner currentEmail={user?.email ?? null} />}

        <Navbar
          userEmail={user?.email ?? null}
          userName={user?.fullName ?? null}
          avatarUrl={user?.avatarUrl ?? null}
          isSandbox={sandboxActive}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10"
        >
          {children}
        </main>

        <footer className="relative z-10 border-t border-amber-300/15 bg-[#071811]/70 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-amber-100/70">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            NorthPole Santa — Private Google-verified Secret Santa rooms for friends, church groups, and campus teams.
          </div>
        </footer>
      </body>
    </html>
  );
}

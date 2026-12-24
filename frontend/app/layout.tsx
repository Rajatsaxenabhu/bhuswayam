import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BHU Certificate Generation Dashboard",
  description: "Generate and manage BHU certificates.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full font-sans antialiased [&::view-transition-old(root)]:animate-none [&::view-transition-new(root)]:animate-none [&::view-transition-old(root)]:mix-blend-normal [&::view-transition-new(root)]:mix-blend-normal`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col lg:has-[[data-app-shell]]:h-svh lg:has-[[data-app-shell]]:overflow-hidden bg-background text-foreground bg-linear-to-br from-sky-100 via-indigo-50 to-violet-100 bg-fixed dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <SiteHeader />
          <div className="flex min-h-0 flex-1 flex-col px-[10%]">{children}</div>
          <SiteFooter />
          <Toaster
            richColors
            position="top-right"
            offset={{ top: 80, right: 24 }}
            mobileOffset={{ top: 72, left: 16, right: 16 }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import { PageBackdrop } from "@/components/page-backdrop";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { FRAME } from "@/lib/layout";
import { cn } from "@/lib/utils";
import "./globals.css";

const appSans = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-app-sans",
  weight: "200 800",
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "BHU Certificate Generation Dashboard",
  description: "Generate and manage BHU certificates.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${appSans.variable} h-full font-sans antialiased [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&::view-transition-old(root)]:animate-none [&::view-transition-new(root)]:animate-none [&::view-transition-old(root)]:mix-blend-normal [&::view-transition-new(root)]:mix-blend-normal`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col lg:has-[[data-app-shell]:not([style*=none])]:h-svh lg:has-[[data-app-shell]:not([style*=none])]:overflow-hidden text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <PageBackdrop />
          <SiteHeader />
          <div className={cn(FRAME, "flex min-h-0 flex-1 flex-col")}>{children}</div>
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

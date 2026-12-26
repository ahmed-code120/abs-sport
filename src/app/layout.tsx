import type { Metadata } from "next";import { Geist, Geist_Mono } from "next/font/google";import "./globals.css";import StoreProviders from "@/components/store/StoreProviders";
const geistSans=Geist({variable:"--font-geist-sans",subsets:["latin"]});const geistMono=Geist_Mono({variable:"--font-geist-mono",subsets:["latin"]});
export const metadata:Metadata={title:{default:"ABS SPORT | Le sport en mouvement",template:"%s | ABS SPORT"},description:"Découvrez la sélection d’articles de sport et d’équipements d’entraînement ABS SPORT."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr" suppressHydrationWarning><body className={`${geistSans.variable} ${geistMono.variable} antialiased`}><StoreProviders>{children}</StoreProviders></body></html>}

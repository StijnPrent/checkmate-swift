import type React from "react"
import type {Metadata} from "next"
import {Inter} from "next/font/google"
import "./globals.css"
import {UserProvider} from "@/context/user-context"
import {AuthProvider} from "@/context/auth-context"
import Navbar from "@/components/navbar"
import ServiceWorkerRegister from "./sw-register"

const inter = Inter({subsets: ["latin"]})

export const metadata: Metadata = {
    title: "ExpertFind - Connect with Professionals",
    description: "Find experts to help you with second-hand purchases",
    manifest: "/manifest.json",
    themeColor: "#4f46e5",
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "ExpertFind",
    },
    viewport: {
        width: "device-width",
        initialScale: 1,
        maximumScale: 1,
        userScalable: false,
    },
    icons: {
        icon: "/icons/icon-192x192.png",
        apple: "/icons/apple-icon-180x180.png",
    },
}

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang="en">
        <head>
            <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-icon-180x180.png"/>
            <meta name="apple-mobile-web-app-capable" content="yes"/>
            <meta name="apple-mobile-web-app-status-bar-style" content="default"/>
            <meta name="apple-mobile-web-app-title" content="ExpertFind"/>
            <meta name="format-detection" content="telephone=no"/>
            <meta name="mobile-web-app-capable" content="yes"/>
        </head>
        <body className={`${inter.className} h-screen flex flex-col`}>
        <ServiceWorkerRegister/>
        <AuthProvider>
            <UserProvider>
                <Navbar/>
                <main className="flex-1 flex flex-col">
                    {children}
                </main>
            </UserProvider>
        </AuthProvider>
        </body>
        </html>
    )
}

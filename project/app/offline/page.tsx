import Link from "next/link"
import { Button } from "@/components/ui/button"
import { WifiOff } from "lucide-react"

export default function OfflinePage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
            <div className="text-center max-w-md">
                <div className="flex justify-center mb-6">
                    <div className="bg-slate-100 p-4 rounded-full">
                        <WifiOff className="h-12 w-12 text-slate-600" />
                    </div>
                </div>
                <h1 className="text-3xl font-bold mb-4">You're offline</h1>
                <p className="text-slate-600 mb-8">
                    It looks like you've lost your internet connection. Please check your connection and try again.
                </p>
                <Link href="/">
                    <Button>Try Again</Button>
                </Link>
            </div>
        </div>
    )
}

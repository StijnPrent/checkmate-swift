"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useUser } from "@/context/user-context"
import { useAuth } from "@/context/auth-context"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MessageSquare, User, Settings, Menu, LogOut } from "lucide-react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { useState } from "react"

export default function Navbar() {
  const { isAuthenticated, logout } = useAuth()
  const pathname = usePathname()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  // Don't show navbar on auth pages
  if (pathname.startsWith("/auth/")) {
    return null
  }

  return (
      <header className="border-b bg-white top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold">
            ExpertFind
          </Link>

          {/* Mobile menu */}
          <div className="md:hidden">
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <div className="flex flex-col gap-4 mt-8">
                  <Link href="/" onClick={() => setIsMenuOpen(false)}>
                    <div className="py-2 px-4 hover:bg-slate-100 rounded-md">Home</div>
                  </Link>
                  {isAuthenticated ? (
                      <>
                        <Link href="/chat" onClick={() => setIsMenuOpen(false)}>
                          <div className="py-2 px-4 hover:bg-slate-100 rounded-md">Messages</div>
                        </Link>
                        <Link href="/profile" onClick={() => setIsMenuOpen(false)}>
                          <div className="py-2 px-4 hover:bg-slate-100 rounded-md">Profile</div>
                        </Link>
                        <div
                            className="py-2 px-4 hover:bg-slate-100 rounded-md text-red-600"
                            onClick={() => {
                              logout()
                              setIsMenuOpen(false)
                            }}
                        >
                          Logout
                        </div>
                      </>
                  ) : (
                      <>
                        <Link href="/login" onClick={() => setIsMenuOpen(false)}>
                          <div className="py-2 px-4 hover:bg-slate-100 rounded-md">Login</div>
                        </Link>
                        <Link href="/register" onClick={() => setIsMenuOpen(false)}>
                          <div className="py-2 px-4 hover:bg-slate-100 rounded-md">Register</div>
                        </Link>
                      </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop menu */}
          <div className="hidden md:flex items-center gap-4">
            {isAuthenticated ? (
                <>
                  <Link href="/chat">
                    <Button variant="ghost" size="icon">
                      <MessageSquare className="h-5 w-5" />
                    </Button>
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <User className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <Link href="/profile">
                        <DropdownMenuItem>
                          <Settings className="mr-2 h-4 w-4" />
                          <span>Edit Profile</span>
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuItem onClick={logout} className="text-red-600">
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Logout</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
            ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost">Login</Button>
                  </Link>
                  <Link href="/register">
                    <Button>Register</Button>
                  </Link>
                </>
            )}
          </div>
        </div>
      </header>
  )
}

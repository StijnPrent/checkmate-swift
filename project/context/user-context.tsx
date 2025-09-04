// app/context/user-context.tsx
'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react"
import { useAuth } from "./auth-context"    // your existing auth context
import {API_BASE_URL} from "../../Projects/ai-voice-agent-frontend/lib/api-config";

// Mirror the shape your `/user` endpoint returns
export type UserDTO = {
  userId: number
  email: string
  userType: "customer" | "professional"
  firstName: string
  lastName: string
  phoneNumber: string
  profileImageUrl: string | null
  locationId: { id: number; city: string; province: string; country: string }
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
}

interface UserContextType {
  user: UserDTO | null
  isLoading: boolean
  error: string | null
}

const UserContext = createContext<UserContextType | undefined>(undefined)

export function UserProvider({ children }: { children: ReactNode }) {
  const { token, isAuthenticated } = useAuth()
  const [user, setUser]         = useState<UserDTO | null>(null)
  const [isLoading, setLoading] = useState(true)
  const [error, setError]       = useState<string | null>(null)

  useEffect(() => {
    // Reset any prior state
    setUser(null)
    setError(null)
    setLoading(true)

    if (!isAuthenticated || !token) {
      // Not logged in
      setLoading(false)
      return
    }

    // Fetch the current user
    fetch(`${API_BASE_URL}/user`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
        .then(async (res) => {
          if (!res.ok) {
            const text = await res.text()
            throw new Error(text || "Failed to fetch user")
          }
          return res.json() as Promise<UserDTO>
        })
        .then((data) => {
          setUser(data)
        })
        .catch((err: any) => {
          console.error("User fetch error:", err)
          setError(err.message)
        })
        .finally(() => {
          setLoading(false)
        })
  }, [isAuthenticated, token])

  return (
      <UserContext.Provider value={{ user, isLoading, error }}>
        {children}
      </UserContext.Provider>
  )
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) {
    throw new Error("useUser must be used inside <UserProvider>")
  }
  return ctx
}

"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/context/auth-context"
import { formatDistanceToNow } from "date-fns"
import type { Chat, Message } from "@/types/chat"
import { io, type Socket } from "socket.io-client"
import { API_BASE_URL } from "../../Projects/ai-voice-agent-frontend/lib/api-config"

export default function RecentChats() {
    const { token, isLoading: authLoading } = useAuth()
    const [chats, setChats] = useState<Chat[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [socket, setSocket] = useState<Socket | null>(null)

    // 1) Fetch your initial chats
    useEffect(() => {
        if (authLoading) return
        if (!token) {
            setIsLoading(false)
            return
        }

        fetch(`${API_BASE_URL}/chat?limit=3`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(res => {
                if (!res.ok) throw new Error("Failed to load chats")
                return res.json()
            })
            .then((chatsData) => {
                setChats(chatsData)
            })
            .catch(err => {
                console.error("Error loading recent chats:", err)
                setChats([])
            })
            .finally(() => setIsLoading(false))
    }, [token, authLoading])

    // 2) Open socket once token is present
    useEffect(() => {
        if (!token) return
        const s = io(API_BASE_URL, { auth: { token } })
        setSocket(s)

        // 3) Listen for incoming messages
        s.on("new-message", (payload: { chatId: number; message: Message }) => {
            setChats(curr => {
                return curr.map(chat => {
                    console.log(chat.unreadMessages)
                    if (chat.chatId !== payload.chatId) return chat
                    return {
                        ...chat,
                        lastMessage: payload.message,
                        // bump the unread count by one
                        unreadMessages: (chat.unreadMessages || 0) + 1,
                    }
                })
            })
        })

        return () => {
            s.disconnect()
        }
    }, [token])

    // after your fetch effect, add this:
    useEffect(() => {
        if (!socket) return
        // join each room so the server will send us those new-message events
        chats.forEach(chat => {
            socket.emit("join-chat", chat.chatId)
            console.log("joined room chat-%d", chat.chatId)
        })
    }, [socket, chats])


    if (authLoading || isLoading) {
        return (
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle>Recent Conversations</CardTitle>
                </CardHeader>
                <CardContent className="h-48 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle>Recent Conversations</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
                {chats.length === 0 ? (
                    <div className="text-center py-6 text-slate-500">
                        <p>No conversations yet</p>
                    </div>
                ) : (
                    chats.map(chat => {
                        const partner = chat.chatPartner
                        if (!partner) return null

                        return (
                            <Link
                                key={chat.chatId}
                                href={`/chat/${chat.chatId}`}
                                className="block"
                            >
                                <div className="flex relative items-center space-x-4 rounded-md p-2 hover:bg-slate-100 transition-colors">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage
                                            src={partner.profileImageUrl}
                                            alt={`${partner.firstName} ${partner.lastName}`}
                                            className="object-cover"
                                        />
                                        <AvatarFallback>
                                            {partner.firstName[0] + partner.lastName[0]}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm font-medium leading-none">
                                                {partner.firstName} {partner.lastName}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {formatDistanceToNow(
                                                    new Date(chat.lastMessage.createdAt),
                                                    { addSuffix: true }
                                                )}
                                            </p>
                                        </div>
                                        <p className="text-xs text-slate-500 truncate">
                                            {chat.lastMessage.content}
                                        </p>
                                    </div>
                                    {chat.unreadMessages > 0 && (
                                        <div className="absolute flex justify-center items-center h-5 w-5 -left-3 top-0 rounded-full bg-blue-500 text-xs text-white">
                                            {chat.unreadMessages}
                                        </div>
                                    )}
                                </div>
                            </Link>
                        )
                    })
                )}
                <Link href="/chat" className="block">
                    <div className="rounded-md p-2 text-center text-sm text-blue-500 hover:bg-slate-100 transition-colors">
                        View all messages
                    </div>
                </Link>
            </CardContent>
        </Card>
    )
}

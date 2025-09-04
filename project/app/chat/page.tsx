"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatDistanceToNow } from "date-fns"
import { useAuth } from "@/context/auth-context"
import type {Chat, Message} from "@/types/chat"
import {API_BASE_URL} from "../../../Projects/ai-voice-agent-frontend/lib/api-config";
import {io, type Socket} from "socket.io-client";

export default function ChatListPage() {
    const router = useRouter()
    const { token, isLoading: authLoading } = useAuth()
    const [chats, setChats] = useState<Chat[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [socket, setSocket] = useState<Socket | null>(null)

    useEffect(() => {
        if (authLoading) return

        if (!token) {
            setIsLoading(false)
            return
        }

        setIsLoading(true)

        fetch(`${API_BASE_URL}/chat`, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        })
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load chats")
                return res.json()
            })
            .then((chatsData) => {
                if (!Array.isArray(chatsData)) throw new Error("Invalid chat data format")
                setChats(chatsData)
            })
            .catch((err) => {
                console.error("Error loading chats:", err)
                setError("Failed to load conversations")
                setChats([])
            })
            .finally(() => {
                setIsLoading(false)
            })
    }, [token, authLoading])

    useEffect(() => {
        if (!token) return
        const s = io(API_BASE_URL, { auth: { token } })
        setSocket(s)

        // 3) Listen for incoming messages
        s.on("new-message", (payload: { chatId: number; message: Message }) => {
            setChats(currChats => {
                // 1. Update the matching chat object
                const updatedChats = currChats.map(chat =>
                    chat.chatId === payload.chatId
                        ? {
                            ...chat,
                            lastMessage: payload.message,
                            unreadMessages: (chat.unreadMessages || 0) + 1,
                        }
                        : chat
                );

                // 2. Pull out the updated chat
                const updatedChat = updatedChats.find(c => c.chatId === payload.chatId)!;

                // 3. Filter it out of the list, then re‐unshift it to the front
                const others = updatedChats.filter(c => c.chatId !== payload.chatId);
                return [updatedChat, ...others];
            });
        });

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

    const handleChatSelect = (chatId: number) => {
        router.push(`/chat/${chatId}`)
    }

    if (isLoading || authLoading) {
        return (
            <div className="container mx-auto px-4 py-8 max-w-3xl">
                <h1 className="text-2xl font-bold mb-6">Berichten</h1>
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="container mx-auto px-4 py-8 max-w-3xl">
                <h1 className="text-2xl font-bold mb-6">Berichten</h1>
                <div className="border rounded-lg overflow-hidden">
                    <div className="p-8 text-center text-slate-500">
                        <p>{error}</p>
                        <button onClick={() => window.location.reload()} className="mt-4 text-blue-500 hover:text-blue-700">
                            Try again
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-4 py-8 max-w-3xl">
            <h1 className="text-2xl font-bold mb-6">Berichten</h1>

            <div className="border rounded-lg overflow-hidden">
                <div className="p-4 bg-slate-50 border-b">
                    <h2 className="font-semibold">Recente Conversaties</h2>
                </div>
                <div>
                    {chats.length === 0 ? (
                        <div className="p-8 text-center text-slate-500">
                            <p>No conversations yet</p>
                        </div>
                    ) : (
                        chats.map((chat) => {
                            const partner = chat.chatPartner
                            if (!partner) return null

                            return (
                                <div
                                    key={chat.chatId}
                                    className="p-4 border-b cursor-pointer hover:bg-slate-50 transition-colors"
                                    onClick={() => handleChatSelect(chat.chatId)}
                                >
                                    <div className="flex items-center">
                                        <Avatar className="h-12 w-12 mr-4">
                                            <AvatarImage
                                                src={partner.profileImageUrl}
                                                alt={`${partner.firstName} ${partner.lastName}`}
                                            />
                                            <AvatarFallback>
                                                {partner.firstName[0] + partner.lastName[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <h3 className="font-medium truncate">{`${partner.firstName} ${partner.lastName}`}</h3>
                                                <span className="text-xs text-slate-500">
                                                    {formatDistanceToNow(new Date(chat.lastMessage.createdAt), {
                                                        addSuffix: true,
                                                    })}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <p className="text-sm text-slate-600 truncate">
                                                    {chat.lastMessage.content}
                                                </p>
                                                {chat.unreadMessages > 0 && (
                                                    <span className="bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center ml-2">
                                                        {chat.unreadMessages}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}

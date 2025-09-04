"use client"

import type React from "react"
import type {Message, Chat, User} from "@/types/chat"

import {useState, useRef, useEffect} from "react"
import {useRouter, useParams} from "next/navigation"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar"
import {Send, ArrowLeft, X, Loader2} from "lucide-react"
import ReviewModal from "@/components/review-modal"
import {io, type Socket} from "socket.io-client"
import {useAuth} from "@/context/auth-context"
import {format} from "date-fns"
import {API_BASE_URL} from "../../../../Projects/ai-voice-agent-frontend/lib/api-config";

export default function ChatPage() {
    const {isAuthenticated, token} = useAuth()
    const router = useRouter()
    const {id} = useParams() as { id: string }

    const [chatId, setChatId] = useState<string | null>(null)
    const [chat, setChat] = useState<Chat | null>(null)
    const [messages, setMessages] = useState<Message[]>([]);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [newMessage, setNewMessage] = useState("")
    const [showReviewModal, setShowReviewModal] = useState(false)
    const [isChatClosed, setIsChatClosed] = useState(false)
    const [socket, setSocket] = useState<Socket | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [currentUserInfo, setCurrentUserInfo] = useState<User | null>(null)

    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null)


    useEffect(() => {
        if (id) setChatId(id)
    }, [id])

    useEffect(() => {
        if (!isAuthenticated || !token) return

        const s = io(`${API_BASE_URL}`, {
            auth: {token}
        })
        setSocket(s)

        return () => {
            s.disconnect();
        };
    }, [isAuthenticated, token])

    useEffect(() => {
        if (!isAuthenticated || !token) return

        fetch(`${API_BASE_URL}/user`, {
            headers: {Authorization: `Bearer ${token}`}
        })
            .then(res => res.json())
            .then(setCurrentUserInfo)
            .catch(err => console.error("Failed to fetch current user info:", err))
    }, [isAuthenticated, token])

    useEffect(() => {
        if (socket && chatId) {
            socket.emit("join-chat", chatId)
        }
    }, [socket, chatId])

    useEffect(() => {
        if (!chatId || !isAuthenticated || !token || !currentUserInfo) return

        setIsLoading(true)
        fetch(`${API_BASE_URL}/chat/${chatId}`, {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            }
        })
            .then(res => res.json())
            .then(data => {
                setChat(data)
                setIsChatClosed(!data.isActive)
            })
            .catch(err => {
                console.error("Error loading chat:", err)
                setError("Failed to load chat information")
            })
            .finally(() => setIsLoading(false))
    }, [chatId, isAuthenticated, token, currentUserInfo])

    // Initial message loading
    useEffect(() => {
        if (chatId && token) {
            setMessages([]);
            setHasMore(true);
            loadInitialMessages();
            readMessages()
        }
    }, [chatId, token]);

    // Auto-scroll to bottom on initial load and new messages
    useEffect(() => {
        if (!isLoadingMore) {
            messagesEndRef.current?.scrollIntoView({behavior: "auto"});
        }
    }, [messages, isLoading]);

    // Setup scroll event listener to detect when user is near the top
    useEffect(() => {
        const container = messagesContainerRef.current;
        if (!container) return;

        const handleScroll = () => {
            console.log("Scroll position:", container.scrollTop);

            // If scrolled to top or near top (50px from top)
            if (container.scrollTop < 50 && hasMore && !isLoadingMore) {
                console.log("Near top, should load more messages");
                loadMoreMessages();
            }
        };

        container.addEventListener('scroll', handleScroll);
        return () => {
            container.removeEventListener('scroll', handleScroll);
        };
    }, [hasMore, isLoadingMore, messages]);

    // Function to load initial messages
    const loadInitialMessages = async () => {
        if (!chatId || !token || isLoadingMore) return;

        setIsLoading(true);
        console.log("Loading initial messages");

        try {
            const res = await fetch(`${API_BASE_URL}/message/${chatId}?limit=50`, {
                headers: {Authorization: `Bearer ${token}`}
            });

            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }

            const newMessages: Message[] = await res.json();
            console.log(`Received ${newMessages.length} initial messages`);

            // If we received fewer messages than we asked for, there are no more to load
            if (newMessages.length < 50) {
                setHasMore(false);
            }

            // Sort messages by creation time (oldest to newest)
            const sortedMessages = [...newMessages].sort((a, b) =>
                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );

            setMessages(sortedMessages);
        } catch (err) {
            console.error("Failed to load initial messages", err);
        } finally {
            setIsLoading(false);
        }
    };

    const readMessages = async () => {
        if (!chatId || !token) return

        try {
            await fetch(`${API_BASE_URL}/message/${chatId}/read`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            })
        } catch (error) {
            console.error("Failed to mark messages as read:", error)
        }
    }

    // Function to load more messages (older messages)
    const loadMoreMessages = async () => {
        if (!chatId || !token || isLoadingMore || !hasMore || messages.length === 0) {
            console.log("Skipping load more because:", {
                chatId: !!chatId,
                token: !!token,
                isLoadingMore,
                hasMore,
                messagesLength: messages.length
            });
            return;
        }

        // Clear any existing timeout
        if (loadingTimeoutRef.current) {
            clearTimeout(loadingTimeoutRef.current);
        }

        // Use a timeout to prevent multiple rapid calls
        loadingTimeoutRef.current = setTimeout(async () => {
            try {
                setIsLoadingMore(true);

                // Store current first message scroll position
                const firstMessage = document.getElementById(`message-${messages[0].messageId}`);
                const originalHeight = firstMessage?.getBoundingClientRect().top;

                const oldestMessageId = messages[0].messageId;
                console.log(`Loading messages before ID: ${oldestMessageId}`);

                // Make sure we're using the correct API endpoint and query parameters
                const res = await fetch(`${API_BASE_URL}/message/${chatId}?limit=10&before=${oldestMessageId}`, {
                    headers: {Authorization: `Bearer ${token}`}
                });

                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }

                const newMessages: Message[] = await res.json();
                console.log(`Received ${newMessages.length} older messages`);

                // If we received fewer messages than we asked for, there are no more to load
                if (newMessages.length < 50) {
                    console.log("No more messages to load");
                    setHasMore(false);
                }

                if (newMessages.length === 0) {
                    console.log("No messages received, setting hasMore to false");
                    setHasMore(false);
                    setIsLoadingMore(false);
                    return;
                }

                // Sort and add older messages at the beginning
                const existingIds = new Set(messages.map(m => m.messageId));
                const filteredNewMessages = newMessages
                    .filter(m => !existingIds.has(m.messageId))
                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

                console.log(`Adding ${filteredNewMessages.length} new messages to the beginning`);

                setMessages(prev => [...filteredNewMessages, ...prev]);

                // Restore scroll position after messages are added
                setTimeout(() => {
                    if (firstMessage && originalHeight !== undefined) {
                        const newPosition = firstMessage.getBoundingClientRect().top;
                        const scrollDiff = newPosition - originalHeight;
                        console.log("Adjusting scroll position by:", scrollDiff);
                        if (messagesContainerRef.current) {
                            messagesContainerRef.current.scrollTop += scrollDiff;
                        }
                    }
                    setIsLoadingMore(false);
                }, 50);

            } catch (err) {
                console.error("Failed to load older messages", err);
                setIsLoadingMore(false);
            }
        }, 300);
    };

    // Handle new incoming messages via WebSocket
    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (data: { chatId: number; message: any }) => {
            setMessages(curr => {
                const next = curr.some(m => m.messageId === data.message.messageId)
                    ? curr
                    : [...curr, data.message];
                return next;
            });


            // auto-scroll if you’re near the bottom:
            const c = messagesContainerRef.current;
            if (c && (c.scrollHeight - c.scrollTop - c.clientHeight) < 100) {
                setTimeout(() => messagesEndRef.current?.scrollIntoView({behavior: "smooth"}), 50);
            }
        };

        socket.on("new-message", handleNewMessage);
        return () => {
            socket.off("new-message", handleNewMessage);
        };
    }, [socket]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !chatId || !token || !currentUserInfo) return;

        const messageContent = newMessage;
        setNewMessage("");

        try {
            const response = await fetch(`${API_BASE_URL}/message/add`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({chatId: Number(chatId), content: messageContent})
            });

            if (!response.ok) console.error("Failed to save message:", await response.text());

            // Scroll to bottom after sending
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({behavior: "smooth"});
            }, 100);
        } catch (error) {
            console.error("Failed to persist message:", error);
        }
    }

    const handleCloseChat = () => {
        if (currentUserInfo?.userType === "professional") {
            handleSkipReview()
        } else {
            setShowReviewModal(true)
        }
    }

    const handleReviewSubmit = async (review: { rating: number; comment: string }) => {
        console.log("Review submitted:", review)
        if (!chatId || !token || !currentUserInfo) return

        console.log('test')

        try {
            // Submit review to API
            await fetch(`${API_BASE_URL}/chat/${chatId}/close`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    id: currentUserInfo.userId,
                    rating: review.rating,
                    comment: review.comment,
                }),
            })

            setIsChatClosed(true)
            setShowReviewModal(false)

            // Refresh chat data to get updated status
            const res = await fetch(`${API_BASE_URL}/chat/${chatId}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            })
            const updatedChat = await res.json()
            setChat(updatedChat)
        } catch (error) {
            console.error("Failed to close chat:", error)
        }
    }

    const handleSkipReview = async () => {
        if (!chatId || !token || !currentUserInfo) return

        try {
            // Close chat without review
            await fetch(`${API_BASE_URL}/chat/${chatId}/close`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({id: currentUserInfo.userId}),
            })

            setIsChatClosed(true)
            setShowReviewModal(false)

            // Refresh chat data
            const res = await fetch(`${API_BASE_URL}/chat/${chatId}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            })
            const updatedChat = await res.json()
            setChat(updatedChat)
        } catch (error) {
            console.error("Failed to close chat:", error)
        }
    }

    // Add a manual load more button for debugging
    const handleManualLoadMore = () => {
        console.log("Manual load more triggered");
        if (!isLoadingMore && hasMore && messages.length > 0) {
            loadMoreMessages();
        }
    };

    if (isLoading && !chat) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        )
    }

    if (error || !chat) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <h2 className="text-xl font-semibold mb-2">{error || "Conversation not found"}</h2>
                    <Button onClick={() => router.push("/chat")}>Back to Messages</Button>
                </div>
            </div>
        )
    }

    // Use chatPartner from the updated model
    const {requestId} = chat;
    const partner = chat.chatPartner;

    // Get the professional information for the review modal
    const isProfessional = chat.chatPartner.userType === "professional";
    const professionalId = isProfessional ? chat.chatPartner.userId : chat.user.userId;
    const professionalName = isProfessional
        ? `${chat.chatPartner.firstName} ${chat.chatPartner.lastName}`
        : `${chat.user.firstName} ${chat.user.lastName}`;

    return (
        <div className="flex flex-col flex-1 min-h-0">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 p-4 bg-white border-b flex items-center justify-between">
                <div className="flex items-center">
                    <Button variant="ghost" size="icon" onClick={() => router.push("/chat")} className="mr-2">
                        <ArrowLeft className="h-5 w-5"/>
                    </Button>
                    <Avatar className="h-10 w-10 mr-3">
                        <AvatarImage src={partner.profileImageUrl} alt={`${partner.firstName} ${partner.lastName}`}/>
                        <AvatarFallback>
                            {partner.firstName[0] + partner.lastName[0]}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <h2 className="font-semibold">{`${partner.firstName} ${partner.lastName}`}</h2>
                        {partner.userType && (
                            <p className="text-xs text-slate-500">{partner.userType}</p>
                        )}
                    </div>
                </div>
                {!isChatClosed && (
                    <Button variant="outline" size="sm" onClick={handleCloseChat} className="gap-1">
                        <X className="h-4 w-4"/> Afronden
                    </Button>
                )}
            </div>

            {/* Scrollable messages region */}
            <div className="flex-1 min-h-0 flex flex-col">
                {isChatClosed && (
                    <div className="bg-slate-100 p-3 text-center text-slate-600 text-sm flex-shrink-0">
                        Deze chat is afgesloten. Bedankt voor het gebruiken van onze service.
                    </div>
                )}
                <div
                    ref={messagesContainerRef}
                    className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50"
                >
                    {hasMore && (
                        <div className="flex justify-center pb-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleManualLoadMore}
                                disabled={isLoadingMore}
                            >
                                {isLoadingMore ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin"/> Laden...
                                    </>
                                ) : (
                                    "Load older messages"
                                )}
                            </Button>
                        </div>
                    )}

                    {isLoading && messages.length === 0 ? (
                        <div className="flex items-center justify-center h-full">
                            <Loader2 className="h-8 w-8 animate-spin text-blue-500"/>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex items-center justify-center h-full">
                            <p className="text-slate-500">Nog geen berichten. Start de conversatie!</p>
                        </div>
                    ) : (
                        messages.map(message => {
                            const isCurrentUser =
                                currentUserInfo && message.senderId === currentUserInfo.userId;
                            const time = new Date(message.createdAt);
                            return (
                                <div
                                    key={message.messageId}
                                    id={`message-${message.messageId}`}
                                    className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                                >
                                    {!isCurrentUser && (
                                        <Avatar className="h-8 w-8 mr-2 self-end">
                                            <AvatarImage
                                                src={partner.profileImageUrl}
                                                alt={`${partner.firstName} ${partner.lastName}`}
                                            />
                                            <AvatarFallback>
                                                {partner.firstName[0] + partner.lastName[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div
                                        className={`max-w-[70%] p-3 rounded-lg ${
                                            isCurrentUser
                                                ? "bg-blue-500 text-white rounded-br-none"
                                                : "bg-white rounded-bl-none shadow-sm"
                                        }`}
                                    >
                                        <p>{message.content}</p>
                                        <p
                                            className={`text-xs mt-1 ${
                                                isCurrentUser ? "text-blue-100" : "text-slate-500"
                                            }`}
                                        >
                                            {format(time, "h:mm a")}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef}/>
                </div>
            </div>

            {/* Sticky Input Bar */}
            <form
                onSubmit={handleSendMessage}
                className="sticky bottom-0 z-10 p-4 bg-white border-t flex gap-2 items-center"
            >
                <Input
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    placeholder={isChatClosed ? "This chat is closed" : "Type your message..."}
                    className="flex-1"
                    disabled={isChatClosed}
                />
                <Button type="submit" size="icon" disabled={!newMessage.trim() || isChatClosed}>
                    <Send className="h-4 w-4"/>
                </Button>
            </form>

            {/* Review Modal */}
            {currentUserInfo?.userType !== "professional" && (
                <ReviewModal
                    open={showReviewModal}
                    onOpenChange={setShowReviewModal}
                    professionalId={String(professionalId)}
                    requestId={String(requestId)}
                    professionalName={professionalName}
                    onReviewSubmit={handleReviewSubmit}
                    onSkip={handleSkipReview}
                />
            )}
        </div>
    )
}
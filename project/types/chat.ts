// Updated types.ts file to match the new model structure

export interface User {
    userId: number;
    email: string;
    userType: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    profileImageUrl: string;
    locationId: number;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string;
}

export interface Message {
    messageId: number;
    chatId: number;
    senderId: number; // Changed from sender object to senderId number
    content: string;
    isRead: boolean;
    createdAt: string;
}

export interface Chat {
    chatId: number;
    requestId: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    closedAt: string | null;
    unreadMessages: number;
    lastMessage: Message;
    user: User;         // Current user
    chatPartner: User;  // The other person in the conversation
}
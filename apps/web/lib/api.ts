const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

// Types
export interface User {
    id: string;
    username: string;
    avatar: string | null;
}

export interface Message {
    id: string;
    content: string;
    chatId: string;
    senderId: string;
    createdAt: string;
    sender: User;
}

export interface Chat {
    id: string;
    name: string | null;
    type: "DIRECT" | "GROUP";
    createdAt: string;
    participants: {
        id: string;
        user: User;
    }[];
    messages: Message[];
}

// API Functions
export async function register(username: string, password: string): Promise<User> {
    const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Registration failed");
    }
    return res.json();
}

export async function login(username: string, password: string): Promise<User> {
    const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Login failed");
    }
    return res.json();
}

export async function getChats(userId: string): Promise<Chat[]> {
    const res = await fetch(`${API_URL}/chats`, {
        headers: { "x-user-id": userId },
    });
    if (!res.ok) throw new Error("Failed to fetch chats");
    return res.json();
}

export async function createChat(userId: string, participantIds: string[], name?: string): Promise<Chat> {
    const res = await fetch(`${API_URL}/chats`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-user-id": userId,
        },
        body: JSON.stringify({ name, participantIds }),
    });
    if (!res.ok) throw new Error("Failed to create chat");
    return res.json();
}

export async function getMessages(userId: string, chatId: string): Promise<Message[]> {
    const res = await fetch(`${API_URL}/chats/${chatId}/messages`, {
        headers: { "x-user-id": userId },
    });
    if (!res.ok) throw new Error("Failed to fetch messages");
    return res.json();
}

export async function sendMessage(userId: string, chatId: string, content: string): Promise<Message> {
    const res = await fetch(`${API_URL}/chats/${chatId}/messages`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-user-id": userId,
        },
        body: JSON.stringify({ content }),
    });
    if (!res.ok) throw new Error("Failed to send message");
    return res.json();
}

export async function getUsers(): Promise<User[]> {
    const res = await fetch(`${API_URL}/users`);
    if (!res.ok) throw new Error("Failed to fetch users");
    return res.json();
}

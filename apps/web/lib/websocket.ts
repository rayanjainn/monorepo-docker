"use client";

import { useEffect, useRef, useCallback } from "react";
import type { Message, User } from "./api";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8081";

type MessageHandler = (message: Message) => void;
type TypingHandler = (data: { chatId: string; userId: string; username: string; isTyping: boolean }) => void;

interface WebSocketMessage {
    type: string;
    message?: Message;
    chatId?: string;
    userId?: string;
    username?: string;
    isTyping?: boolean;
    chatIds?: string[];
}

export function useWebSocket(
    user: User | null,
    onMessage: MessageHandler,
    onTyping: TypingHandler
) {
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const connect = useCallback(() => {
        if (!user) return;

        const ws = new WebSocket(`${WS_URL}?userId=${user.id}&username=${user.username}`);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log("WebSocket connected");
        };

        ws.onmessage = (event) => {
            try {
                const data: WebSocketMessage = JSON.parse(event.data);

                switch (data.type) {
                    case "new_message":
                        if (data.message && data.message.id) {
                            onMessage(data.message);
                        }
                        break;
                    case "user_typing":
                        if (data.chatId && data.userId && data.username) {
                            onTyping({
                                chatId: data.chatId,
                                userId: data.userId,
                                username: data.username,
                                isTyping: !!data.isTyping,
                            });
                        }
                        break;
                }
            } catch (err) {
                console.error("WebSocket message parse error:", err);
            }
        };

        ws.onclose = () => {
            console.log("WebSocket disconnected, reconnecting...");
            reconnectTimeoutRef.current = setTimeout(connect, 3000);
        };

        ws.onerror = (error) => {
            console.error("WebSocket error:", error);
        };
    }, [user, onMessage, onTyping]);

    useEffect(() => {
        connect();

        return () => {
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, [connect]);

    const sendMessage = useCallback((chatId: string, content: string) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: "send_message",
                chatId,
                content,
            }));
        }
    }, []);

    const sendTyping = useCallback((chatId: string, isTyping: boolean) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: "typing",
                chatId,
                isTyping,
            }));
        }
    }, []);

    const joinChat = useCallback((chatId: string) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: "join_chat",
                chatId,
            }));
        }
    }, []);

    return { sendMessage, sendTyping, joinChat };
}

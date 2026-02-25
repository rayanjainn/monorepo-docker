import { prisma } from "db/client";

interface WebSocketData {
  userId: string;
  username: string;
  chatIds: Set<string>;
}

const clients = new Map<string, Set<import("bun").ServerWebSocket<WebSocketData>>>();

function broadcastToChat(chatId: string, message: object, excludeWs?: import("bun").ServerWebSocket<WebSocketData>) {
  const chatClients = clients.get(chatId);
  if (chatClients) {
    const payload = JSON.stringify(message);
    chatClients.forEach((ws) => {
      if (ws !== excludeWs && ws.readyState === 1) {
        ws.send(payload);
      }
    });
  }
}

Bun.serve<WebSocketData>({
  port: 8081,
  fetch(req, server) {
    const url = new URL(req.url);

    // Health check endpoint
    if (url.pathname === "/health") {
      return new Response(JSON.stringify({ status: "ok" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // WebSocket upgrade
    const userId = url.searchParams.get("userId");
    const username = url.searchParams.get("username");

    if (!userId || !username) {
      return new Response("Missing userId or username", { status: 400 });
    }

    const upgraded = server.upgrade(req, {
      data: {
        userId,
        username,
        chatIds: new Set<string>(),
      },
    });

    if (upgraded) {
      return undefined;
    }

    return new Response("Upgrade failed", { status: 500 });
  },
  websocket: {
    async open(ws) {
      console.log(`🔌 User ${ws.data.username} connected`);

      // Get user's chats and join them
      const userChats = await prisma.chatParticipant.findMany({
        where: { userId: ws.data.userId },
        select: { chatId: true },
      });

      userChats.forEach(({ chatId }) => {
        ws.data.chatIds.add(chatId);
        if (!clients.has(chatId)) {
          clients.set(chatId, new Set());
        }
        clients.get(chatId)!.add(ws);
      });

      ws.send(JSON.stringify({ type: "connected", chatIds: Array.from(ws.data.chatIds) }));
    },

    async message(ws, message) {
      try {
        const data = JSON.parse(message.toString());

        switch (data.type) {
          case "join_chat": {
            const { chatId } = data;

            // Verify user is participant
            const participant = await prisma.chatParticipant.findUnique({
              where: {
                userId_chatId: { userId: ws.data.userId, chatId },
              },
            });

            if (participant) {
              ws.data.chatIds.add(chatId);
              if (!clients.has(chatId)) {
                clients.set(chatId, new Set());
              }
              clients.get(chatId)!.add(ws);
              ws.send(JSON.stringify({ type: "joined_chat", chatId }));
            }
            break;
          }

          case "send_message": {
            const { chatId, content } = data;

            if (!ws.data.chatIds.has(chatId)) {
              ws.send(JSON.stringify({ type: "error", message: "Not in this chat" }));
              return;
            }

            // Save message to database
            const newMessage = await prisma.message.create({
              data: {
                content,
                chatId,
                senderId: ws.data.userId,
              },
              include: {
                sender: {
                  select: { id: true, username: true, avatar: true },
                },
              },
            });

            // Broadcast to all clients in the chat
            broadcastToChat(chatId, {
              type: "new_message",
              message: newMessage,
            });
            break;
          }

          case "typing": {
            const { chatId, isTyping } = data;

            if (ws.data.chatIds.has(chatId)) {
              broadcastToChat(chatId, {
                type: "user_typing",
                chatId,
                userId: ws.data.userId,
                username: ws.data.username,
                isTyping,
              }, ws);
            }
            break;
          }
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
        ws.send(JSON.stringify({ type: "error", message: "Invalid message format" }));
      }
    },

    close(ws) {
      console.log(`👋 User ${ws.data.username} disconnected`);

      // Remove from all chat rooms
      ws.data.chatIds.forEach((chatId) => {
        const chatClients = clients.get(chatId);
        if (chatClients) {
          chatClients.delete(ws);
          if (chatClients.size === 0) {
            clients.delete(chatId);
          }
        }
      });
    },
  },
});

console.log("🚀 WebSocket server running on port 8081");

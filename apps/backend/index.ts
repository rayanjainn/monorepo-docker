import express from "express";
import cors from "cors";
import { prisma } from "db/client";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// ============ AUTH ROUTES ============

// Register a new user
app.post("/auth/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required" });
      return;
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUser) {
      res.status(400).json({ error: "Username already taken" });
      return;
    }

    const user = await prisma.user.create({
      data: {
        username,
        password, // In production, hash this!
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      },
    });

    res.json({
      id: user.id,
      username: user.username,
      avatar: user.avatar,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "Failed to register user" });
  }
});

// Login user
app.post("/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user || user.password !== password) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    res.json({
      id: user.id,
      username: user.username,
      avatar: user.avatar,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Failed to login" });
  }
});

// Get current user
app.get("/auth/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      id: user.id,
      username: user.username,
      avatar: user.avatar,
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

// ============ CHAT ROUTES ============

// Get all chats for a user
app.get("/chats", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;

    if (!userId) {
      res.status(401).json({ error: "User ID required" });
      return;
    }

    const chats = await prisma.chat.findMany({
      where: {
        participants: {
          some: { userId },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            sender: {
              select: { id: true, username: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(chats);
  } catch (error) {
    console.error("Get chats error:", error);
    res.status(500).json({ error: "Failed to get chats" });
  }
});

// Create a new chat
app.post("/chats", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    const { name, type, participantIds } = req.body;

    if (!userId) {
      res.status(401).json({ error: "User ID required" });
      return;
    }

    // Ensure current user is in participants
    const allParticipants = [...new Set([userId, ...(participantIds || [])])];

    const chat = await prisma.chat.create({
      data: {
        name: name || null,
        type: type || "DIRECT",
        participants: {
          create: allParticipants.map((id) => ({ userId: id })),
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
      },
    });

    res.json(chat);
  } catch (error) {
    console.error("Create chat error:", error);
    res.status(500).json({ error: "Failed to create chat" });
  }
});

// Get messages for a chat
app.get("/chats/:chatId/messages", async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    if (!userId) {
      res.status(401).json({ error: "User ID required" });
      return;
    }

    // Verify user is participant
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        userId_chatId: { userId, chatId },
      },
    });

    if (!participant) {
      res.status(403).json({ error: "Not a participant of this chat" });
      return;
    }

    const messages = await prisma.message.findMany({
      where: { chatId },
      include: {
        sender: {
          select: { id: true, username: true, avatar: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    res.json(messages);
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({ error: "Failed to get messages" });
  }
});

// Send a message
app.post("/chats/:chatId/messages", async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId = req.headers["x-user-id"] as string;
    const { content } = req.body;

    if (!userId) {
      res.status(401).json({ error: "User ID required" });
      return;
    }

    if (!content) {
      res.status(400).json({ error: "Message content required" });
      return;
    }

    // Verify user is participant
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        userId_chatId: { userId, chatId },
      },
    });

    if (!participant) {
      res.status(403).json({ error: "Not a participant of this chat" });
      return;
    }

    const message = await prisma.message.create({
      data: {
        content,
        chatId,
        senderId: userId,
      },
      include: {
        sender: {
          select: { id: true, username: true, avatar: true },
        },
      },
    });

    res.json(message);
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// Get all users (for starting new chats)
app.get("/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, avatar: true },
    });
    res.json(users);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ error: "Failed to get users" });
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(8080, () => {
  console.log("🚀 Backend server running on port 8080");
});

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MessageSquare, Send, Plus, Search, Users, LogOut, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import * as api from "@/lib/api";
import type { User, Chat, Message } from "@/lib/api";
import { useWebSocket } from "@/lib/websocket";

// Auth Form Component
function AuthForm({ onAuth }: { onAuth: (user: User) => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = isLogin
        ? await api.login(username, password)
        : await api.register(username, password);
      localStorage.setItem("user", JSON.stringify(user));
      onAuth(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent mb-4 animate-pulse-glow">
            <MessageSquare className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold gradient-text mb-2">ChatterBox</h1>
          <p className="text-muted-foreground">Connect instantly, chat seamlessly</p>
        </div>

        {/* Auth Card */}
        <div className="glass rounded-2xl p-8 animate-fade-in">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                Username
              </label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                Password
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            {error && (
              <div className="text-destructive text-sm bg-destructive/10 p-3 rounded-lg">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <span className="animate-pulse">Please wait...</span>
              ) : isLogin ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <span className="text-primary font-medium">
                {isLogin ? "Sign up" : "Sign in"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Chat List Sidebar
function ChatSidebar({
  user,
  chats,
  selectedChat,
  onSelectChat,
  onNewChat,
  onLogout,
}: {
  user: User;
  chats: Chat[];
  selectedChat: Chat | null;
  onSelectChat: (chat: Chat) => void;
  onNewChat: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="w-80 h-full flex flex-col border-r border-border bg-card/30">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar src={user.avatar} alt={user.username} fallback={user.username} />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-card" />
            </div>
            <div>
              <p className="font-semibold text-sm">{user.username}</p>
              <p className="text-xs text-muted-foreground">Online</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onLogout} title="Logout">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search chats..." className="pl-9" />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {chats.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No chats yet</p>
            <p className="text-xs">Start a new conversation!</p>
          </div>
        ) : (
          chats.map((chat) => {
            if (!chat) return null;
            const otherParticipants = (chat.participants || []).filter(
              (p) => p?.user?.id && p?.user?.id !== user.id
            );
            const displayName =
              chat.name ||
              (otherParticipants.length > 0
                ? otherParticipants.map((p) => p.user?.username).filter(Boolean).join(", ")
                : "New Chat");
            const lastMessage = chat.messages?.[0];

            return (
              <button
                key={chat.id}
                onClick={() => onSelectChat(chat)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200",
                  "hover:bg-secondary/50",
                  selectedChat?.id === chat.id && "bg-secondary"
                )}
              >
                <Avatar
                  src={otherParticipants?.[0]?.user?.avatar}
                  alt={displayName}
                  fallback={displayName}
                />
                <div className="flex-1 text-left min-w-0">
                  <p className="font-medium text-sm truncate">{displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {lastMessage?.content || "No messages yet"}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* New Chat Button */}
      <div className="p-4 border-t border-border">
        <Button onClick={onNewChat} className="w-full gap-2">
          <Plus className="w-4 h-4" />
          New Chat
        </Button>
      </div>
    </div>
  );
}

// Message Bubble
function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  return (
    <div
      className={cn(
        "flex gap-3 max-w-[75%] animate-fade-in",
        isOwn ? "ml-auto flex-row-reverse" : ""
      )}
    >
      {!isOwn && (
        <Avatar
          src={message.sender.avatar}
          alt={message.sender.username}
          fallback={message.sender.username}
          size="sm"
        />
      )}
      <div
        className={cn(
          "px-4 py-2 rounded-2xl",
          isOwn
            ? "bg-gradient-to-r from-primary to-accent text-primary-foreground rounded-tr-sm"
            : "bg-secondary rounded-tl-sm"
        )}
      >
        {(!isOwn && message.sender) && (
          <p className="text-xs font-medium text-muted-foreground mb-1">
            {message.sender.username || "Unknown User"}
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap break-words">{message.content || ""}</p>
        <p className={cn("text-[10px] mt-1", isOwn ? "text-white/70" : "text-muted-foreground")}>
          {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }) : ""}
        </p>
      </div>
    </div>
  );
}

// Chat Area
function ChatArea({
  user,
  chat,
  messages,
  onSendMessage,
  typingUsers,
}: {
  user: User;
  chat: Chat;
  messages: Message[];
  onSendMessage: (content: string) => void;
  typingUsers: Map<string, string>;
}) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const otherParticipants = (chat.participants || []).filter((p) => p.user?.id !== user.id);
  const displayName =
    chat.name || otherParticipants.map((p) => p.user?.username).join(", ") || "New Chat";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const typingList = Array.from(typingUsers.values()).filter(
    (username) => username !== user.username
  );

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Chat Header */}
      <div className="p-4 border-b border-border glass">
        <div className="flex items-center gap-3">
          <Avatar
            src={otherParticipants?.[0]?.user?.avatar}
            alt={displayName}
            fallback={displayName}
            size="lg"
          />
          <div>
            <h2 className="font-semibold text-lg">{displayName || "Chat"}</h2>
            <p className="text-sm text-muted-foreground">
              {(chat.participants || []).length} participants
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <Sparkles className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg font-medium">Start the conversation!</p>
            <p className="text-sm">Send a message to begin chatting.</p>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={message.senderId === user.id}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator */}
      {typingList.length > 0 && (
        <div className="px-4 py-2 text-sm text-muted-foreground animate-pulse">
          {typingList.join(", ")} {typingList.length === 1 ? "is" : "are"} typing...
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-border glass">
        <div className="flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button type="submit" disabled={!input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

// New Chat Modal
function NewChatModal({
  user,
  onClose,
  onCreateChat,
}: {
  user: User;
  onClose: () => void;
  onCreateChat: (participantIds: string[], name?: string) => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [chatName, setChatName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getUsers()
      .then((allUsers) => {
        setUsers((allUsers || []).filter((u) => u.id !== user.id));
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch users:", err);
        setLoading(false);
      });
  }, [user.id]);

  const handleCreate = () => {
    if (selected.length > 0) {
      onCreateChat(selected, selected.length > 1 ? chatName : undefined);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        className="glass rounded-2xl p-6 w-full max-w-md animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold mb-4 gradient-text">Start New Chat</h2>

        {selected.length > 1 && (
          <div className="mb-4">
            <label className="text-sm font-medium text-muted-foreground mb-2 block">
              Group Name (optional)
            </label>
            <Input
              value={chatName}
              onChange={(e) => setChatName(e.target.value)}
              placeholder="Enter group name..."
            />
          </div>
        )}

        <div className="mb-4">
          <label className="text-sm font-medium text-muted-foreground mb-2 block">
            Select participants
          </label>
          <div className="max-h-60 overflow-y-auto space-y-2 border border-border rounded-lg p-2">
            {loading ? (
              <p className="text-center py-4 text-muted-foreground">Loading users...</p>
            ) : users.length === 0 ? (
              <p className="text-center py-4 text-muted-foreground">No other users found</p>
            ) : (
              users.map((u) => {
                if (!u) return null;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() =>
                      setSelected((prev) =>
                        prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                      )
                    }
                    className={cn(
                      "w-full flex items-center gap-3 p-2 rounded-lg transition-colors",
                      selected.includes(u.id) ? "bg-primary/20" : "hover:bg-secondary"
                    )}
                  >
                    <Avatar src={u.avatar} alt={u.username} fallback={u.username} size="sm" />
                    <span className="font-medium text-sm">{u.username}</span>
                    {selected.includes(u.id) && (
                      <span className="ml-auto text-primary">✓</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={selected.length === 0} className="flex-1">
            Create Chat
          </Button>
        </div>
      </div>
    </div>
  );
}

// Empty State
function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
      <div className="relative mb-6">
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
          <MessageSquare className="w-16 h-16 opacity-50" />
        </div>
        <div className="absolute inset-0 rounded-full animate-pulse-glow" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Welcome to ChatterBox</h2>
      <p className="text-center max-w-sm">
        Select a chat from the sidebar or start a new conversation to begin messaging.
      </p>
    </div>
  );
}

// Main Chat App
export default function ChatApp() {
  const [user, setUser] = useState<User | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());

  // Handle incoming WebSocket messages
  const handleNewMessage = useCallback((message: Message) => {
    if (!message || !message.id) return;
    setMessages((prev) => {
      if (!Array.isArray(prev)) return [message];
      if (prev.some((m) => m?.id === message.id)) return prev;
      return [...prev, message];
    });
    // Update chat list with new message
    setChats((prev) => {
      if (!Array.isArray(prev)) return [];
      return prev.map((chat) =>
        chat && chat.id === message.chatId ? { ...chat, messages: [message] } : chat
      );
    });
  }, []);

  const handleTyping = useCallback(
    (data: { chatId: string; userId: string; username: string; isTyping: boolean }) => {
      if (!data) return;
      if (data.chatId === selectedChat?.id) {
        setTypingUsers((prev) => {
          const next = new Map(prev);
          if (data.isTyping) {
            next.set(data.userId, data.username);
          } else {
            next.delete(data.userId);
          }
          return next;
        });
      }
    },
    [selectedChat?.id]
  );

  const { sendMessage: wsSendMessage, joinChat } = useWebSocket(
    user,
    handleNewMessage,
    handleTyping
  );

  // Load user from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, []);

  // Load chats when user is set
  useEffect(() => {
    if (user) {
      api.getChats(user.id)
        .then(setChats)
        .catch((err) => {
          console.error("Failed to fetch chats:", err);
          // If 401/404, the user probably doesn't exist anymore (DB reset)
          handleLogout();
        });
    }
  }, [user]);

  // Load messages when chat is selected
  useEffect(() => {
    if (user && selectedChat) {
      api.getMessages(user.id, selectedChat.id)
        .then(setMessages)
        .catch((err) => {
          console.error("Failed to fetch messages:", err);
          setMessages([]);
        });
      joinChat(selectedChat.id);
    }
  }, [user, selectedChat, joinChat]);

  const handleAuth = (authUser: User) => {
    setUser(authUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setUser(null);
    setChats([]);
    setSelectedChat(null);
    setMessages([]);
  };

  const handleSendMessage = async (content: string) => {
    if (!user || !selectedChat) return;

    // Send via WebSocket for real-time. The WS server handles persistence.
    wsSendMessage(selectedChat.id, content);
  };

  const handleCreateChat = async (participantIds: string[], name?: string) => {
    if (!user) return;
    try {
      const newChat = await api.createChat(user.id, participantIds, name);
      setChats((prev) => [newChat, ...prev]);
      setMessages([]);
      setSelectedChat(newChat);
      setShowNewChat(false);
    } catch (err) {
      console.error("Failed to create chat:", err);
    }
  };

  if (!user) {
    return <AuthForm onAuth={handleAuth} />;
  }

  return (
    <div className="h-screen flex overflow-hidden">
      <ChatSidebar
        user={user}
        chats={chats}
        selectedChat={selectedChat}
        onSelectChat={setSelectedChat}
        onNewChat={() => setShowNewChat(true)}
        onLogout={handleLogout}
      />

      {selectedChat ? (
        <ChatArea
          user={user}
          chat={selectedChat}
          messages={messages}
          onSendMessage={handleSendMessage}
          typingUsers={typingUsers}
        />
      ) : (
        <EmptyState />
      )}

      {showNewChat && (
        <NewChatModal
          user={user}
          onClose={() => setShowNewChat(false)}
          onCreateChat={handleCreateChat}
        />
      )}
    </div>
  );
}

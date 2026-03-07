import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatArea from "@/components/chat/ChatArea";
import UpgradeModal from "@/components/chat/UpgradeModal";
import DocumentUploadModal from "@/components/chat/DocumentUploadModal";
import type { Conversation, Message } from "@/types/chat";
import * as api from "@/services/api";
import * as convService from "@/services/conversations";
import { parseSSEStream } from "@/services/sse";
import { uploadChatImage } from "@/services/storage";

const ChatPage = () => {
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showDocument, setShowDocument] = useState(false);
  const [isAnalyzingDocument, setIsAnalyzingDocument] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
  }, [loading, user]);

  useEffect(() => {
    if (user) loadConversations();
  }, [user]);

  // ─── Data Loading ────────────────────────────────

  const loadConversations = async () => {
    setIsLoadingConversations(true);
    const data = await convService.fetchConversations();
    setConversations(data);
    setIsLoadingConversations(false);
  };

  const loadMessages = async (convId: string) => {
    const data = await convService.fetchMessages(convId);
    setMessages(data);
    setActiveConversation(convId);
  };

  // ─── Conversation CRUD ───────────────────────────

  const createNewChat = async () => {
    const data = await convService.createConversation(user!.id, "New Chat");
    if (data) {
      setConversations((prev) => [data, ...prev]);
      setActiveConversation(data.id);
      setMessages([]);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    await convService.deleteConversation(id);
    if (activeConversation === id) {
      setActiveConversation(null);
      setMessages([]);
    }
    setConversations((prev) => prev.filter((c) => c.id !== id));
  };

  // ─── Helpers ─────────────────────────────────────

  const ensureConversation = async (title: string): Promise<string | null> => {
    if (activeConversation) return activeConversation;
    const data = await convService.createConversation(user!.id, title);
    if (data) {
      setActiveConversation(data.id);
      setConversations((prev) => [data, ...prev]);
      return data.id;
    }
    return null;
  };

  const handleApiError = (err: unknown, fallbackMsg: string) => {
    if (err instanceof api.ApiError && err.status === 402) {
      setShowUpgrade(true);
    } else {
      const message = err instanceof Error ? err.message : fallbackMsg;
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  // ─── Send Chat Message ──────────────────────────

  const sendMessage = async (content: string, imageDataUrls?: string[]) => {
    if ((!content.trim() && (!imageDataUrls || imageDataUrls.length === 0)) || isStreaming) return;
    if (profile && profile.credits <= 0) { setShowUpgrade(true); return; }

    const title = content.trim() ? content.slice(0, 50) : "📷 Image Chat";
    const convId = await ensureConversation(title);
    if (!convId) return;

    // Display message with image previews
    let displayContent = content;
    if (imageDataUrls && imageDataUrls.length > 0) {
      const imgMarkdown = imageDataUrls.map((url) => `![Uploaded Image](${url})`).join("\n");
      displayContent = imgMarkdown + (content ? `\n\n${content}` : "\n\nWhat's in this image?");
    }

    const userMsg: Message = { role: "user", content: displayContent };
    const allMessages = [...messages, userMsg];
    setMessages(allMessages);
    setIsStreaming(true);

    let assistantContent = "";

    try {
      // Build multimodal messages for the API
      const apiMessages = allMessages.map((m) => {
        // Check if this message has base64 images (data: URLs)
        const dataUrlRegex = /!\[.*?\]\((data:image\/[^)]+)\)/g;
        const dataUrls: string[] = [];
        let match;
        while ((match = dataUrlRegex.exec(m.content)) !== null) {
          dataUrls.push(match[1]);
        }

        if (dataUrls.length > 0) {
          const textContent = m.content.replace(/!\[.*?\]\(data:image\/[^)]+\)/g, "").trim();
          const parts: any[] = [];
          if (textContent) {
            parts.push({ type: "text", text: textContent });
          } else {
            parts.push({ type: "text", text: "What's in this image? Describe it in detail and extract any text you can see." });
          }
          for (const url of dataUrls) {
            parts.push({ type: "image_url", image_url: { url } });
          }
          return { role: m.role, content: parts };
        }
        return { role: m.role, content: m.content };
      });

      const resp = await api.streamChat(session!.access_token, apiMessages, convId);

      await parseSSEStream(resp, (delta) => {
        assistantContent += delta;
        setMessages([...allMessages, { role: "assistant", content: assistantContent }]);
      });

      await refreshProfile();
      const conv = conversations.find((c) => c.id === convId);
      if (conv && conv.title === "New Chat") {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, title: title } : c))
        );
      }
    } catch (err) {
      if (err instanceof api.ApiError && err.status === 402) {
        setShowUpgrade(true);
        setMessages(messages);
      } else {
        handleApiError(err, "Failed to send message");
      }
    }
    setIsStreaming(false);
  };

  // ─── Image Generation ───────────────────────────

  const handleGenerateImage = async (prompt: string) => {
    if (!prompt.trim() || isGeneratingImage) return;

    const convId = await ensureConversation(`🖼️ ${prompt.slice(0, 45)}`);
    if (!convId) return;

    const userMsg: Message = { role: "user", content: `🖼️ Generate image: ${prompt}` };
    setMessages((prev) => [...prev, userMsg]);
    setIsGeneratingImage(true);

    try {
      const data = await api.generateImage(session!.access_token, prompt, convId);
      const assistantMsg: Message = {
        role: "assistant",
        content: `![Generated Image](${data.imageUrl})\n\n${data.text || ""}`,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      await refreshProfile();
    } catch (err) {
      if (err instanceof api.ApiError && err.status === 402) {
        setShowUpgrade(true);
        setMessages((prev) => prev.slice(0, -1));
      } else {
        handleApiError(err, "Image generation failed");
      }
    }
    setIsGeneratingImage(false);
  };

  // ─── Image Upload ────────────────────────────────

  const handleUploadImage = async (file: File) => {
    if (!user) return;
    setIsUploadingImage(true);

    try {
      const convId = await ensureConversation(`📷 Image upload`);
      if (!convId) { setIsUploadingImage(false); return; }

      const publicUrl = await uploadChatImage(user.id, file);

      const userMsg: Message = { role: "user", content: `📷 Uploaded image:\n\n![Uploaded Image](${publicUrl})` };
      setMessages((prev) => [...prev, userMsg]);

      // Save to DB
      await convService.insertMessage(convId, "user", userMsg.content);

      toast({ title: "Image uploaded", description: "Your image has been shared in the chat." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast({ title: "Upload Error", description: message, variant: "destructive" });
    }
    setIsUploadingImage(false);
  };

  // ─── Document Analysis ──────────────────────────

  const analyzeDocument = async (documentText: string, action: string) => {
    setIsAnalyzingDocument(true);

    const convId = await ensureConversation(`📄 Document: ${action}`);
    if (!convId) { setIsAnalyzingDocument(false); return; }

    const userMsg: Message = { role: "user", content: `📄 Document analysis: ${action}` };
    setMessages((prev) => [...prev, userMsg]);
    setShowDocument(false);

    let assistantContent = "";

    try {
      const resp = await api.streamDocumentAnalysis(session!.access_token, documentText, action, convId);

      await parseSSEStream(resp, (delta) => {
        assistantContent += delta;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantContent } : m));
          }
          return [...prev, { role: "assistant", content: assistantContent }];
        });
      });

      await refreshProfile();
    } catch (err) {
      if (err instanceof api.ApiError && err.status === 402) {
        setShowUpgrade(true);
        setMessages((prev) => prev.slice(0, -1));
      } else {
        handleApiError(err, "Document analysis failed");
      }
    }
    setIsAnalyzingDocument(false);
  };

  // ─── Upgrade ────────────────────────────────────

  const handleUpgrade = async (credits: number) => {
    try {
      const data = await api.purchaseCredits(session!.access_token, credits);
      if (data.success) {
        await refreshProfile();
        setShowUpgrade(false);
        toast({ title: "Credits Added!", description: `You now have ${data.credits} credits.` });
      } else {
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Purchase failed", variant: "destructive" });
    }
  };

  // ─── Render ─────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      <ChatSidebar
        conversations={conversations}
        activeConversation={activeConversation}
        onSelectConversation={loadMessages}
        onNewChat={createNewChat}
        onDeleteConversation={handleDeleteConversation}
        credits={profile?.credits ?? 0}
        plan={profile?.plan ?? "free"}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onUpgrade={() => setShowUpgrade(true)}
        userName={profile?.name || profile?.email || "User"}
        isLoading={isLoadingConversations}
      />
      <ChatArea
        messages={messages}
        isStreaming={isStreaming}
        onSendMessage={sendMessage}
        onGenerateImage={handleGenerateImage}
        isGeneratingImage={isGeneratingImage}
        hasActiveConversation={!!activeConversation}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
        onOpenDocumentUpload={() => setShowDocument(true)}
        onUploadImage={handleUploadImage}
        isUploadingImage={isUploadingImage}
      />
      <UpgradeModal open={showUpgrade} onClose={() => setShowUpgrade(false)} onUpgrade={handleUpgrade} />
      <DocumentUploadModal
        open={showDocument}
        onClose={() => setShowDocument(false)}
        onAnalyze={analyzeDocument}
        isAnalyzing={isAnalyzingDocument}
      />
    </div>
  );
};

export default ChatPage;

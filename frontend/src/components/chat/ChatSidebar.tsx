import { Sparkles, Plus, MessageSquare, Trash2, CreditCard, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import type { Conversation } from "@/types/chat";

interface ChatSidebarProps {
  conversations: Conversation[];
  activeConversation: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  credits: number;
  plan: string;
  isOpen: boolean;
  onToggle: () => void;
  onUpgrade: () => void;
  userName: string;
  isLoading?: boolean;
}

const SidebarSkeleton = () => (
  <div className="space-y-2 px-1">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="flex items-center gap-2 px-3 py-2.5">
        <Skeleton className="w-4 h-4 rounded" />
        <Skeleton className="h-4 flex-1" style={{ width: `${60 + Math.random() * 30}%` }} />
      </div>
    ))}
  </div>
);

const ChatSidebar = ({
  conversations,
  activeConversation,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  credits,
  plan,
  isOpen,
  onToggle,
  onUpgrade,
  userName,
  isLoading = false,
}: ChatSidebarProps) => {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div
      className={`${
        isOpen ? "w-72" : "w-0"
      } transition-all duration-300 bg-sidebar border-r border-sidebar-border flex flex-col overflow-hidden shrink-0`}
    >
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <span className="font-display font-bold text-foreground text-sm">QuickAI</span>
            <p className="text-xs text-muted-foreground">Intelligent AI Assistant</p>
          </div>
        </Link>
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl gradient-bg text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" /> New Chat
        </button>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        <p className="text-xs text-muted-foreground font-medium px-2 mb-2">Recent Chats</p>
        {isLoading ? (
          <SidebarSkeleton />
        ) : conversations.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No conversations yet</p>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors text-sm ${
                activeConversation === conv.id
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              }`}
              onClick={() => onSelectConversation(conv.id)}
            >
              <MessageSquare className="w-4 h-4 shrink-0 text-muted-foreground" />
              <span className="truncate flex-1">{conv.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteConversation(conv.id);
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Bottom */}
      <div className="p-3 border-t border-sidebar-border space-y-2">
        <button
          onClick={onUpgrade}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-sidebar-accent transition-colors"
        >
          <CreditCard className="w-4 h-4 text-primary" />
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">Credits: {credits}</p>
            <p className="text-xs text-muted-foreground">{plan === "pro" ? "Pro plan" : "Click to upgrade"}</p>
          </div>
        </button>
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-primary-foreground text-xs font-bold">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{userName}</p>
            <p className="text-xs text-muted-foreground">Online</p>
          </div>
          <button onClick={handleSignOut} className="text-muted-foreground hover:text-foreground transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatSidebar;

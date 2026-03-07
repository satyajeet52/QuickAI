import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Menu, Image, Loader2, FileText, Download, ImagePlus, Paperclip, Copy, Check, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/types/chat";

interface Attachment {
  type: "image" | "file";
  file: File;
  preview?: string;
}

interface ChatAreaProps {
  messages: Message[];
  isStreaming: boolean;
  onSendMessage: (content: string, imageDataUrls?: string[]) => void;
  onGenerateImage: (prompt: string) => void;
  isGeneratingImage: boolean;
  hasActiveConversation: boolean;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
  onOpenDocumentUpload: () => void;
  onUploadImage: (file: File) => void;
  isUploadingImage: boolean;
}

function extractImageUrls(content: string): string[] {
  const regex = /!\[.*?\]\((.*?)\)/g;
  const urls: string[] = [];
  let match;
  while ((match = regex.exec(content)) !== null) urls.push(match[1]);
  return urls;
}

async function downloadFile(url: string, filename: string) {
  try {
    const resp = await fetch(url);
    const blob = await resp.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(url, "_blank");
  }
}

function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
      title="Copy to clipboard"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
};

const ChatArea = ({
  messages,
  isStreaming,
  onSendMessage,
  onGenerateImage,
  isGeneratingImage,
  hasActiveConversation,
  onToggleSidebar,
  sidebarOpen,
  onOpenDocumentUpload,
  onUploadImage,
  isUploadingImage,
}: ChatAreaProps) => {
  const [input, setInput] = useState("");
  const [imageMode, setImageMode] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && attachments.length === 0) || isStreaming || isGeneratingImage) return;

    // Collect image data URLs from attachments
    const imageDataUrls: string[] = [];
    for (const att of attachments) {
      if (att.type === "image") {
        const dataUrl = await fileToBase64(att.file);
        imageDataUrls.push(dataUrl);
      }
    }
    setAttachments([]);

    if (imageMode && !imageDataUrls.length) {
      onGenerateImage(input.trim());
    } else {
      onSendMessage(input.trim(), imageDataUrls.length > 0 ? imageDataUrls : undefined);
    }
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 200) + "px";
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (file.type.startsWith("image/")) {
        const preview = URL.createObjectURL(file);
        setAttachments((prev) => [...prev, { type: "image", file, preview }]);
      } else {
        setAttachments((prev) => [...prev, { type: "file", file }]);
      }
    });
    e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => {
      const att = prev[index];
      if (att.preview) URL.revokeObjectURL(att.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    Array.from(files).forEach((file) => {
      if (file.type.startsWith("image/")) {
        const preview = URL.createObjectURL(file);
        setAttachments((prev) => [...prev, { type: "image", file, preview }]);
      } else {
        setAttachments((prev) => [...prev, { type: "file", file }]);
      }
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const suggestions = [
    { icon: "💬", text: "Write a blog post about AI" },
    { icon: "🧮", text: "Explain quantum computing" },
    { icon: "🖼️", text: "Generate an image of a sunset" },
    { icon: "📄", text: "Analyze a document" },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0" onDrop={handleDrop} onDragOver={handleDragOver}>
      {/* Header */}
      <div className="h-14 border-b border-border flex items-center px-4 gap-3 shrink-0">
        <button onClick={onToggleSidebar} className="text-muted-foreground hover:text-foreground transition-colors">
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">QuickAI</span>
        </div>
        {imageMode && (
          <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
            🖼️ Image Mode
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4">
            <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center mb-6">
              <Sparkles className="w-8 h-8 text-primary-foreground" />
            </div>
            <h2 className="text-2xl font-bold font-display text-foreground mb-2">How can I help you today?</h2>
            <p className="text-muted-foreground text-center max-w-md mb-8">
              Chat, generate images, upload files, or analyze documents — all in one place.
            </p>
            <div className="grid grid-cols-2 gap-3 max-w-lg w-full">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (s.text.startsWith("Generate an image")) {
                      setImageMode(true);
                      setInput("a beautiful sunset over mountains with vibrant colors");
                    } else if (s.text.startsWith("Analyze")) {
                      onOpenDocumentUpload();
                    } else {
                      onSendMessage(s.text);
                    }
                  }}
                  className="flex items-start gap-3 px-4 py-3 rounded-xl border border-border bg-card text-sm text-foreground hover:border-primary/40 hover:bg-card/80 transition-colors text-left"
                >
                  <span className="text-lg">{s.icon}</span>
                  <span>{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto py-6 px-4 space-y-6">
            {messages.map((msg, i) => {
              const imageUrls = msg.role === "assistant" ? extractImageUrls(msg.content) : [];
              const userImageUrls = msg.role === "user" ? extractImageUrls(msg.content) : [];
              const hasImages = imageUrls.length > 0;
              const plainText = msg.content.replace(/!\[.*?\]\(.*?\)/g, "").trim();

              return (
                <div key={i} className={`flex gap-3 animate-slide-up ${msg.role === "user" ? "justify-end" : ""}`}>
                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center shrink-0 mt-1">
                      <Sparkles className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                  <div className={`max-w-[80%] ${msg.role === "user" ? "" : ""}`}>
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-card border border-border text-foreground"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="prose-chat text-sm">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              img: ({ src, alt }) => (
                                <img
                                  src={src}
                                  alt={alt || "Image"}
                                  className="rounded-xl max-w-full mt-2 border border-border cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => src && window.open(src, "_blank")}
                                />
                              ),
                              code: ({ children, className, ...props }) => {
                                const isBlock = className?.includes("language-") || (props.node?.position && String(children).includes("\n"));
                                if (isBlock) {
                                  const lang = className?.replace("language-", "") || "";
                                  return (
                                    <div className="relative group my-3">
                                      {lang && (
                                        <div className="flex items-center justify-between bg-secondary/80 px-3 py-1.5 rounded-t-lg border border-b-0 border-border">
                                          <span className="text-[11px] text-muted-foreground font-medium uppercase">{lang}</span>
                                          <button
                                            onClick={() => navigator.clipboard.writeText(String(children).replace(/\n$/, ""))}
                                            className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                                          >
                                            <Copy className="w-3 h-3" /> Copy code
                                          </button>
                                        </div>
                                      )}
                                      <pre className={`bg-[hsl(240,15%,5%)] ${lang ? "rounded-b-lg rounded-t-none" : "rounded-lg"} p-4 overflow-x-auto text-[13px] leading-relaxed border border-border`}>
                                        <code className={className}>{children}</code>
                                      </pre>
                                      {!lang && (
                                        <button
                                          onClick={() => navigator.clipboard.writeText(String(children).replace(/\n$/, ""))}
                                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-md bg-secondary text-muted-foreground hover:text-foreground"
                                        >
                                          <Copy className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  );
                                }
                                return <code className="bg-secondary/60 px-1.5 py-0.5 rounded text-[13px] font-mono">{children}</code>;
                              },
                              a: ({ href, children }) => (
                                <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:opacity-80">{children}</a>
                              ),
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div>
                          {userImageUrls.length > 0 && (
                            <div className="mb-2">
                              {userImageUrls.map((url, idx) => (
                                <img
                                  key={idx}
                                  src={url}
                                  alt="Uploaded"
                                  className="rounded-lg max-w-full max-h-48 border border-primary-foreground/20"
                                />
                              ))}
                            </div>
                          )}
                          <p className="text-sm whitespace-pre-wrap">
                            {msg.content.replace(/!\[.*?\]\(.*?\)/g, "").replace(/📷 Uploaded image:\s*/g, "").trim() || "Image uploaded"}
                          </p>
                        </div>
                      )}
                    </div>
                    {/* Action bar for assistant messages */}
                    {msg.role === "assistant" && !isStreaming && (
                      <div className="flex items-center gap-1 mt-1.5 ml-1">
                        <CopyButton text={plainText || msg.content} />
                        {hasImages && imageUrls.map((url, idx) => (
                          <button
                            key={idx}
                            onClick={() => downloadFile(url, `quickai-image-${Date.now()}.png`)}
                            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                            title="Download image"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {imageUrls.length > 1 ? `Image ${idx + 1}` : "Image"}
                          </button>
                        ))}
                        {plainText && (
                          <button
                            onClick={() => downloadText(msg.content, `quickai-response-${Date.now()}.md`)}
                            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                            title="Download as markdown"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Save
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {(isStreaming || isGeneratingImage) && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-primary-foreground" />
                </div>
                <div className="bg-card border border-border rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-primary rounded-full animate-typing" />
                      <span className="w-2 h-2 bg-primary rounded-full animate-typing" style={{ animationDelay: "0.2s" }} />
                      <span className="w-2 h-2 bg-primary rounded-full animate-typing" style={{ animationDelay: "0.4s" }} />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {isGeneratingImage ? "Generating image..." : "Thinking..."}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.txt,.doc,.docx,.md"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Attachment preview */}
      {attachments.length > 0 && (
        <div className="border-t border-border px-4 pt-3">
          <div className="max-w-3xl mx-auto flex gap-2 flex-wrap">
            {attachments.map((att, i) => (
              <div key={i} className="relative group">
                {att.type === "image" && att.preview ? (
                  <img src={att.preview} alt="Preview" className="w-16 h-16 rounded-lg object-cover border border-border" />
                ) : (
                  <div className="w-16 h-16 rounded-lg border border-border bg-secondary flex items-center justify-center">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}
                <button
                  onClick={() => removeAttachment(i)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
                <p className="text-[10px] text-muted-foreground truncate w-16 mt-0.5">{att.file.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="border-t border-border p-4 shrink-0">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <div className="relative bg-card border border-border rounded-2xl focus-within:ring-2 focus-within:ring-primary/50 focus-within:border-primary/50 transition-all">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={imageMode ? "Describe the image you want to generate..." : "Message QuickAI..."}
              className="w-full bg-transparent px-4 pt-3 pb-12 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none min-h-[52px] max-h-[200px]"
              rows={1}
              disabled={isStreaming || isGeneratingImage || isUploadingImage}
            />
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingImage}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors disabled:opacity-50"
                  title="Attach file or image"
                >
                  {isUploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode(!imageMode)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    imageMode
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                  }`}
                  title={imageMode ? "Switch to chat mode" : "Switch to image generation"}
                >
                  <Image className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDocumentUpload}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                  title="Analyze document"
                >
                  <FileText className="w-4 h-4" />
                </button>
              </div>
              <button
                type="submit"
                disabled={(!input.trim() && attachments.length === 0) || isStreaming || isGeneratingImage || isUploadingImage}
                className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center text-primary-foreground disabled:opacity-40 hover:opacity-90 transition-opacity"
              >
                {isGeneratingImage || isStreaming ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground text-center mt-2">
            {imageMode ? "🖼️ Image generation mode — free & unlimited" : "QuickAI can make mistakes. Check important info."}
          </p>
        </form>
      </div>
    </div>
  );
};

export default ChatArea;

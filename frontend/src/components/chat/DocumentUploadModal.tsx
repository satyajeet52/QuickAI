import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Upload, X, BookOpen, List, HelpCircle, PenLine, Loader2 } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;

interface DocumentUploadModalProps {
  open: boolean;
  onClose: () => void;
  onAnalyze: (text: string, action: string) => void;
  isAnalyzing: boolean;
}

const actions = [
  { id: "summarize", label: "Summarize", icon: BookOpen, description: "Get a concise summary" },
  { id: "key-points", label: "Key Points", icon: List, description: "Extract main points" },
  { id: "quiz", label: "Generate Quiz", icon: HelpCircle, description: "Create quiz questions" },
  { id: "rewrite", label: "Rewrite", icon: PenLine, description: "Improve clarity & flow" },
];

const DocumentUploadModal = ({ open, onClose, onAnalyze, isAnalyzing }: DocumentUploadModalProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [documentText, setDocumentText] = useState("");
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError("");

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (f.size > maxSize) {
      setError("File too large. Max 10MB.");
      return;
    }

    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "txt", "docx", "doc", "md"].includes(ext || "")) {
      setError("Unsupported file type. Use PDF, DOCX, TXT, or MD.");
      return;
    }

    setFile(f);
    setIsExtracting(true);

    try {
      if (ext === "txt" || ext === "md") {
        const text = await f.text();
        setDocumentText(text);
      } else if (ext === "pdf") {
        const arrayBuffer = await f.arrayBuffer();
        const text = await extractTextFromPDF(arrayBuffer);
        setDocumentText(text);
      } else if (ext === "docx" || ext === "doc") {
        const arrayBuffer = await f.arrayBuffer();
        const text = await extractTextFromDocx(arrayBuffer);
        setDocumentText(text);
      }
    } catch (err) {
      console.error("File extraction error:", err);
      setError("Could not read file. Try pasting the text instead.");
    }
    setIsExtracting(false);
  };

  const extractTextFromPDF = async (buffer: ArrayBuffer): Promise<string> => {
    try {
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      const pages: string[] = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((item: any) => item.str)
          .join(" ");
        if (pageText.trim()) {
          pages.push(pageText);
        }
      }

      const result = pages.join("\n\n");
      if (!result.trim()) {
        return "Could not extract text from this PDF (it may be image-based). Please paste the text manually.";
      }
      return result;
    } catch (err) {
      console.error("PDF extraction error:", err);
      return "Could not extract text from this PDF. Please paste the text manually.";
    }
  };

  const extractTextFromDocx = async (buffer: ArrayBuffer): Promise<string> => {
    try {
      // DOCX is a ZIP containing XML files. Use basic decompression.
      const bytes = new Uint8Array(buffer);
      const str = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      
      // Try to find and extract text from document.xml within the ZIP
      const textMatches = str.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
      if (textMatches && textMatches.length > 0) {
        const text = textMatches
          .map((m) => m.replace(/<[^>]+>/g, ""))
          .join(" ")
          .trim();
        if (text.length > 10) return text;
      }
      
      return "Could not extract text from this DOCX. Please paste the text manually.";
    } catch {
      return "Could not extract text from this DOCX. Please paste the text manually.";
    }
  };

  const handleSubmit = () => {
    if (!documentText.trim()) {
      setError("No text content. Please upload a file or paste text.");
      return;
    }
    if (!selectedAction) {
      setError("Please select an analysis action.");
      return;
    }
    onAnalyze(documentText, selectedAction);
  };

  const reset = () => {
    setFile(null);
    setDocumentText("");
    setSelectedAction(null);
    setError("");
  };

  const handleClose = () => {
    if (!isAnalyzing) {
      reset();
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border text-foreground max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Document Analysis
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Upload area */}
          {!file ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
            >
              <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-foreground font-medium">Click to upload a document</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, TXT, or MD — max 10MB</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt,.md"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-secondary rounded-xl px-4 py-3">
              <FileText className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB
                  {isExtracting && " — Extracting text..."}
                </p>
              </div>
              {isExtracting ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <button onClick={reset} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Extracted text preview */}
          <div>
            <label className="text-xs text-muted-foreground font-medium mb-1 block">
              {file ? "Extracted text (editable)" : "Or paste text directly"}
            </label>
            <textarea
              value={documentText}
              onChange={(e) => setDocumentText(e.target.value)}
              placeholder="Paste your document text here..."
              className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[120px] max-h-[200px] overflow-y-auto"
              disabled={isAnalyzing || isExtracting}
            />
            {documentText && (
              <p className="text-[10px] text-muted-foreground mt-1">
                {documentText.length.toLocaleString()} characters extracted
              </p>
            )}
          </div>

          {/* Action selection */}
          <div>
            <label className="text-xs text-muted-foreground font-medium mb-2 block">Choose analysis type</label>
            <div className="grid grid-cols-2 gap-2">
              {actions.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedAction(a.id)}
                  disabled={isAnalyzing}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-sm transition-colors ${
                    selectedAction === a.id
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  <a.icon className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="font-medium text-xs">{a.label}</p>
                    <p className="text-[10px] opacity-70">{a.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <Button
            onClick={handleSubmit}
            disabled={isAnalyzing || isExtracting || !documentText.trim() || !selectedAction}
            className="w-full gradient-bg text-primary-foreground hover:opacity-90"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 mr-2" /> Analyze Document
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center">Uses 1 credit per analysis</p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentUploadModal;

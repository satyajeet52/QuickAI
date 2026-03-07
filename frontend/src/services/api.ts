/**
 * Central API service — all backend calls go through here.
 * Components never call fetch() or supabase directly for API logic.
 */

const BASE_URL = import.meta.env.VITE_SUPABASE_URL;

function edgeFnUrl(name: string): string {
  return `${BASE_URL}/functions/v1/${name}`;
}

function authHeaders(accessToken: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
}

/** Errors with an HTTP status code attached */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function handleErrorResponse(resp: Response): Promise<never> {
  const body = await resp.json().catch(() => ({ error: "Unknown error" }));
  throw new ApiError(body.error || "Something went wrong", resp.status);
}

// ─── Chat ──────────────────────────────────────────

export async function streamChat(
  accessToken: string,
  messages: { role: string; content: any }[],
  conversationId: string
): Promise<Response> {
  const resp = await fetch(edgeFnUrl("chat"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ messages, conversationId }),
  });
  if (!resp.ok) await handleErrorResponse(resp);
  return resp;
}

// ─── Image Generation ──────────────────────────────

export interface ImageResult {
  imageUrl: string;
  text?: string;
}

export async function generateImage(
  accessToken: string,
  prompt: string,
  conversationId: string
): Promise<ImageResult> {
  const resp = await fetch(edgeFnUrl("generate-image"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ prompt, conversationId }),
  });
  if (!resp.ok) await handleErrorResponse(resp);
  return resp.json();
}

// ─── Document Analysis ─────────────────────────────

export async function streamDocumentAnalysis(
  accessToken: string,
  documentText: string,
  action: string,
  conversationId: string
): Promise<Response> {
  const resp = await fetch(edgeFnUrl("analyze-document"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ documentText, action, conversationId }),
  });
  if (!resp.ok) await handleErrorResponse(resp);
  return resp;
}

// ─── Credits / Upgrade ─────────────────────────────

export interface UpgradeResult {
  success: boolean;
  credits?: number;
  error?: string;
}

export async function purchaseCredits(
  accessToken: string,
  credits: number
): Promise<UpgradeResult> {
  const resp = await fetch(edgeFnUrl("upgrade"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ credits }),
  });
  return resp.json();
}

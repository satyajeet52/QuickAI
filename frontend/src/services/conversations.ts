/**
 * Conversation & message CRUD via the database client.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Conversation, Message } from "@/types/chat";

export async function fetchConversations(): Promise<Conversation[]> {
  const { data } = await supabase
    .from("conversations")
    .select("id, title, created_at")
    .order("created_at", { ascending: false });
  return (data as Conversation[]) ?? [];
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const { data } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  return (data as Message[]) ?? [];
}

export async function createConversation(
  userId: string,
  title: string
): Promise<Conversation | null> {
  const { data } = await supabase
    .from("conversations")
    .insert({ user_id: userId, title })
    .select()
    .single();
  return data as Conversation | null;
}

export async function deleteConversation(id: string): Promise<void> {
  await supabase.from("conversations").delete().eq("id", id);
}

export async function insertMessage(
  conversationId: string,
  role: string,
  content: string
): Promise<void> {
  await supabase.from("messages").insert({
    conversation_id: conversationId,
    role,
    content,
  });
}

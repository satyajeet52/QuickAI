import { supabase } from "@/integrations/supabase/client";

/**
 * Upload an image file to the chat-images storage bucket.
 * Returns the public URL of the uploaded image.
 */
export async function uploadChatImage(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop() || "png";
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("chat-images")
    .upload(path, file, { contentType: file.type });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data } = supabase.storage.from("chat-images").getPublicUrl(path);
  return data.publicUrl;
}

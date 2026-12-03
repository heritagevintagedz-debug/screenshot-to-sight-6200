import type { Offer } from "./model";

export type MediaKind = "image" | "video" | "audio" | "document";
export type ChatMedia = { kind: MediaKind; url: string; name: string; size?: number };
export type ChatMessage = { id: string; text: string; mine: boolean; time: string; at?: string; edited?: boolean; deleted?: boolean; media?: ChatMedia | undefined };
export const MAX_ATTACHMENT = 20 * 1024 * 1024;
const documentTypes: Record<string, string> = { "application/pdf": "pdf", "text/plain": "txt", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const dangerous = /\.(exe|bat|cmd|com|msi|scr|js|mjs|vbs|ps1|sh|jar|apk|dmg|html?|svg|php|py|dll|lnk|iso)$/i;
// Validates type, extension and size before a file is shown or sent.
export function validateAttachment(file: { name: string; type: string; size: number }, as: "media" | "document"): { kind: MediaKind } | { error: string } {
  if (!file.name || dangerous.test(file.name) || file.type === "image/svg+xml" || file.type.includes("html") || file.type.includes("javascript")) return { error: "Ce type de fichier est bloqué pour votre sécurité." };
  if (file.size <= 0 || file.size > MAX_ATTACHMENT) return { error: "Le fichier doit faire moins de 20 Mo." };
  if (as === "document") {
    const ext = documentTypes[file.type];
    if (!ext || !file.name.toLowerCase().endsWith(ext === "jpg" ? "" : `.${ext}`)) return { error: "Documents acceptés : PDF, TXT, JPG, PNG ou WEBP." };
    return { kind: "document" };
  }
  const kind = file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : file.type.startsWith("audio/") ? "audio" : null;
  return kind ? { kind } : { error: "Choisissez une photo, une vidéo ou un audio." };
}
export const unreadCount = (messages: ChatMessage[], read = 0) => Math.max(0, messages.filter((m) => !m.mine && !m.deleted).length - read);
export const incomingCount = (messages: ChatMessage[]) => messages.filter((m) => !m.mine && !m.deleted).length;
export const canEditMessage = (m: ChatMessage, blocked: boolean) => m.mine && !m.deleted && !m.media && !blocked;
export const canDeleteMessage = (m: ChatMessage) => m.mine && !m.deleted;
export function dateLabel(at: string | undefined, now = new Date()) {
  if (!at) return "Aujourd’hui";
  const d = new Date(at); const day = (x: Date) => x.toDateString();
  if (day(d) === day(now)) return "Aujourd’hui";
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (day(d) === day(y)) return "Hier";
  return new Intl.DateTimeFormat("fr", { day: "numeric", month: "long", year: "numeric" }).format(d);
}
export function preview(m: ChatMessage | undefined) {
  if (!m) return "Aucun message";
  if (m.deleted) return "Message supprimé";
  if (m.media) return { image: "Photo", video: "Vidéo", audio: "Message vocal", document: "Document" }[m.media.kind] + (m.text ? ` · ${m.text}` : "");
  return m.text;
}
export type ConversationSummary = { offer: Offer; last?: ChatMessage | undefined; unread: number };
const normalize = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function conversationList(offers: Offer[], activeIds: string[], conversations: Record<string, ChatMessage[]>, read: Record<string, number>, search: string): ConversationSummary[] {
  const q = normalize(search);
  return activeIds.map((id) => offers.find((o) => o.id === id)).filter((o): o is Offer => !!o)
    .map((offer) => { const msgs = conversations[offer.id] ?? []; return { offer, last: msgs[msgs.length - 1], unread: unreadCount(msgs, read[offer.id]) }; })
    .filter((c) => !q || normalize(`${c.offer.username} ${c.offer.currency} ${preview(c.last)}`).includes(q))
    .reverse();
}

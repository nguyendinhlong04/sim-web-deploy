/**
 * Optional instant-delivery for chat over Socket.io.
 *
 * When the Socket.io server runs in the SAME process as the API routes (the
 * custom `server.ts`), these helpers broadcast immediately. On Vercel
 * (serverless) there is no in-process io instance, so they are no-ops and
 * clients fall back to HTTP polling. Either way the data is already persisted
 * by the API route — this is purely a latency optimization.
 */
import { CHAT_EVENTS } from "@/lib/chat-events";

type ChatIo = {
  to: (room: string) => { emit: (event: string, payload: unknown) => void };
};

function getIo(): ChatIo | null {
  return (globalThis as { __socketio?: ChatIo }).__socketio ?? null;
}

/** Emit a new message to its conversation room (and the agents room for visitor messages). */
export function emitNewMessage(message: { conversationId: string; senderType: string }): void {
  try {
    const io = getIo();
    if (!io) return;
    io.to(`conversation:${message.conversationId}`).emit(CHAT_EVENTS.NEW_MESSAGE, message);
    if (message.senderType === "VISITOR") {
      io.to("agents").emit(CHAT_EVENTS.NEW_MESSAGE, message);
    }
  } catch {
    /* ignore */
  }
}

/** Notify agents that a conversation was created. */
export function emitNewConversation(conversation: unknown): void {
  try {
    getIo()?.to("agents").emit(CHAT_EVENTS.NEW_CONVERSATION, conversation);
  } catch {
    /* ignore */
  }
}

/** Notify agents (and the room) that a conversation was updated/closed. */
export function emitConversationUpdated(conversation: { id: string; status?: string }): void {
  try {
    const io = getIo();
    if (!io) return;
    io.to("agents").emit(CHAT_EVENTS.CONVERSATION_UPDATED, conversation);
    if (conversation.status === "CLOSED") {
      io.to(`conversation:${conversation.id}`).emit(CHAT_EVENTS.CLOSE_CONVERSATION, {
        conversationId: conversation.id,
      });
    }
  } catch {
    /* ignore */
  }
}

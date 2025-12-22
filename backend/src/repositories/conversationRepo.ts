import { firestore } from '../db/firestore';
import { Timestamp, FieldValue } from '@google-cloud/firestore';
import { Conversation, ConversationMessage } from './types';

// Re-export for backward compatibility
export type { Conversation, ConversationMessage };

const collection = firestore.collection('conversations');

function getChatName(): string {
  const now = new Date();
  return now.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export async function createConversation(): Promise<string> {
  const doc = await collection.add({
    name: getChatName(),
    messages: [],
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return doc.id;
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const doc = await collection.doc(id).get();
  if (!doc.exists) return null;
  return {
    id: doc.id,
    name: doc.data()?.name || 'Chat',
    messages: doc.data()?.messages || [],
    createdAt: doc.data()?.createdAt,
    updatedAt: doc.data()?.updatedAt,
  } as Conversation;
}

export async function addMessage(
  conversationId: string,
  role: 'user' | 'assistant',
  content: string
): Promise<void> {
  const ref = collection.doc(conversationId);

  await ref.update({
    messages: FieldValue.arrayUnion({
      role,
      content,
      timestamp: Timestamp.now(),
    }),
    updatedAt: Timestamp.now(),
  });
}

export async function listConversations(): Promise<Array<{ id: string; name?: string; createdAt: Timestamp; updatedAt: Timestamp }>> {
  const snapshot = await collection
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    name: doc.data()?.name,
    createdAt: doc.data()?.createdAt,
    updatedAt: doc.data()?.updatedAt,
  }));
}

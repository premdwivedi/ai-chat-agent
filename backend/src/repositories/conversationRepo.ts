import { firestore } from '../db/firestore';
import { Timestamp, FieldValue } from '@google-cloud/firestore';
import { Conversation, ConversationMessage } from './types';

// Re-export for backward compatibility
export type { Conversation, ConversationMessage };

const collection = firestore.collection('conversations');

export async function createConversation(): Promise<string> {
  const doc = await collection.add({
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
    messages: FieldValue.arrayUnion({ role, content }),
    updatedAt: Timestamp.now(),
  });
}

import { firestore } from '../db/firestore';
import { Timestamp, FieldValue } from '@google-cloud/firestore';

const collection = firestore.collection('conversations');

export async function createConversation() {
  const doc = await collection.add({
    messages: [],
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return doc.id;
}

export async function getConversation(id: string) {
  const doc = await collection.doc(id).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function addMessage(
  conversationId: string,
  role: 'user' | 'assistant',
  content: string
) {
  const ref = collection.doc(conversationId);

  await ref.update({
    messages: FieldValue.arrayUnion({ role, content }),
    updatedAt: Timestamp.now(),
  });
}

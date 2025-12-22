// Factory to switch between SQLite (local) and Firestore (production)
import { ConversationRepository } from './types';

export function createConversationRepo(): ConversationRepository {
  const useFirestore = process.env.USE_FIRESTORE === 'true' || process.env.NODE_ENV === 'production';
  
  if (useFirestore) {
    console.log('📦 Using Firestore for conversations');
    const firestoreRepo = require('./conversationRepo');
    return firestoreRepo;
  } else {
    console.log('📦 Using SQLite for conversations');
    const sqliteRepo = require('./conversationRepo.sqlite');
    return sqliteRepo;
  }
}

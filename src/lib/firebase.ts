import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs, 
  writeBatch 
} from 'firebase/firestore';

const firebaseConfig = {
  projectId: "charged-vial-lcf5x",
  appId: "1:191200232161:web:1faf9e6f210acb45c46da0",
  apiKey: "AIzaSyBmZDsNdJKHCJtPxWBhAHomonIkdqa9sLo",
  authDomain: "charged-vial-lcf5x.firebaseapp.com",
  storageBucket: "charged-vial-lcf5x.firebasestorage.app",
  messagingSenderId: "191200232161"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-vendasmetas-93d95f64-3f25-4965-b753-dfab21a3f7ba");

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

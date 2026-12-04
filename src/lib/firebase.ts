import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import googleServices from '../../public/assets/aistudio/google-services_752ee84e.json';

interface GoogleServicesConfig {
  project_info: {
    project_number: string;
    firebase_url: string;
    project_id: string;
    storage_bucket: string;
  };
  client: Array<{
    client_info?: {
      mobilesdk_app_id?: string;
    };
    api_key?: Array<{
      current_key?: string;
    }>;
  }>;
}

const gs = googleServices as GoogleServicesConfig;
const primaryClient = gs.client?.[0];
const projectId = gs.project_info.project_id;

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || primaryClient?.api_key?.[0]?.current_key || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || gs.project_info.firebase_url,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || gs.project_info.storage_bucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || gs.project_info.project_number,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || primaryClient?.client_info?.mobilesdk_app_id || '',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const db = getDatabase(app);
export default app;

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAjiNALGhFNkpoz1CtrZuB-6E3KV0Hav_E',
  authDomain: 'hypermoto-3d.firebaseapp.com',
  projectId: 'hypermoto-3d',
  storageBucket: 'hypermoto-3d.firebasestorage.app',
  messagingSenderId: '626520893236',
  appId: '1:626520893236:web:f4d420fbdd95362e646761',
  measurementId: 'G-MK0QLHK4MS'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;

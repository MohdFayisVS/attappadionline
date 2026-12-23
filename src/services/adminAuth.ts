import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";

const local = ['local-staging','local-production'].includes(import.meta.env.VITE_ADMIN_AUTH_MODE || '');
function firebaseAuth() {
  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  return getAuth(getApps().length ? getApp() : initializeApp(firebaseConfig));
}
export async function adminFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!local) {
    const user = firebaseAuth().currentUser;
    if (user) headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  }
  return fetch(input, { ...init, headers, credentials:'same-origin' });
}
export async function signInAdmin(email:string,password:string) {
  if (!local) { await signInWithEmailAndPassword(firebaseAuth(),email,password); return; }
  const result=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({email,password})});
  if(!result.ok) throw new Error('Sign-in failed');
}
export async function signOutAdmin() {
  if (!local) { await signOut(firebaseAuth()); return; }
  const result=await fetch('/api/admin/logout',{method:'POST',credentials:'same-origin'});
  if(!result.ok) throw new Error('Sign-out failed');
}
export function subscribeAdmin(callback:(present:boolean)=>void):()=>void {
  if (!local) return onAuthStateChanged(firebaseAuth(),user=>callback(!!user));
  let alive=true;
  adminFetch('/api/admin/session').then(res=>{if(alive)callback(res.ok)},()=>{if(alive)callback(false)});
  return ()=>{alive=false};
}

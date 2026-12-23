// Firebase's real provider is only loaded when a project has been configured.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const configured = Object.values(config).every(Boolean);
let boot;
async function setup() {
  if (!configured) throw new Error('Firebase is not configured.');
  if (!boot) boot = (async () => {
    const [appSDK, authSDK, fireSDK] = await Promise.all([
      import('firebase/app'), import('firebase/auth'), import('firebase/firestore')
    ]);
    const app = appSDK.initializeApp(config);
    return { authSDK, fireSDK, auth: authSDK.getAuth(app), db: fireSDK.getFirestore(app) };
  })();
  return boot;
}
export const listen = async cb => {
  if (configured) {
    const { authSDK:s, auth } = await setup();
    return s.onAuthStateChanged(auth, cb);
  }
  return () => {};
};
export async function register(email,password) {
  const {authSDK:s,auth}=await setup();
  const result=await s.createUserWithEmailAndPassword(auth,email,password);
  await s.sendEmailVerification(result.user);
  return result.user;
}
export async function login(email,password) {const {authSDK:s,auth}=await setup();return (await s.signInWithEmailAndPassword(auth,email,password)).user}
export async function verifyAgain() {const {authSDK:s,auth}=await setup();await s.sendEmailVerification(auth.currentUser)}
export async function checkVerified() {
  const {authSDK:s,auth}=await setup();
  await s.reload(auth.currentUser);
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}
export async function resetPassword(email) {const {authSDK:s,auth}=await setup();await s.sendPasswordResetEmail(auth,email)}
export async function logout() {if(configured){const {authSDK:s,auth}=await setup();if(auth.currentUser) await s.signOut(auth)}}

export class CloudStore {
  constructor(uid) { this.uid = uid; }
  async read() {
    const {fireSDK:s,db}=await setup();
    const [clients,quotes,settings]=await Promise.all([
      s.getDocs(s.collection(db,'users',this.uid,'clients')),
      s.getDocs(s.collection(db,'users',this.uid,'quotes')),
      s.getDoc(s.doc(db,'users',this.uid,'settings','business')),
    ]);
    return { clients:clients.docs.map(d=>({...d.data(),id:d.id})), quotes:quotes.docs.map(d=>({...d.data(),id:d.id})), settings:settings.exists()?settings.data():{business:'My business',email:'',address:''} };
  }
  async save(kind,value) {
    const {fireSDK:s,db}=await setup();
    if(kind==='settings')return s.setDoc(s.doc(db,'users',this.uid,kind,'business'),value);
    const {id,...data}=value;
    return s.setDoc(s.doc(db,'users',this.uid,kind,id),data);
  }
  async remove(kind,id) {const {fireSDK:s,db}=await setup();return s.deleteDoc(s.doc(db,'users',this.uid,kind,id))}
}

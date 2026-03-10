import admin from 'firebase-admin';
import serviceAccount from '../private-keys/firebase/lookalike-app-c7714-firebase-adminsdk-fbsvc-73be5d92cc.json';

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
});

export default admin;

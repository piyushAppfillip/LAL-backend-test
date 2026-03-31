import admin from 'firebase-admin';
import serviceAccount from '../private-keys/firebase/lookalikematch-firebase-adminsdk-fbsvc-0517da363c.json';

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
});

export default admin;

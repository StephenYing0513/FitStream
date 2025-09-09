import firebase from '../utils/firebase.js';
import { getAuth } from 'firebase-admin/auth';

const requireAuth = async (req, res, next) => {
  try {

    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }
    
    const token = authHeader.split(' ')[1];
    const decodedToken = await getAuth(firebase).verifyIdToken(token);
    // console.log('decodedToken', decodedToken);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email
    };
    
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export default requireAuth; 
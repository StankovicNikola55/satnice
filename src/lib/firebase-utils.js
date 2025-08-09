// src/lib/firebase-utils.js
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  limit,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';

// Error handling wrapper
const handleFirebaseError = (error, operation) => {
  console.error(`Firebase ${operation} error:`, error);
  
  // Map Firebase error codes to user-friendly messages
  const errorMessages = {
    'permission-denied': 'Nemate dozvolu za ovu operaciju.',
    'not-found': 'Podaci nisu pronađeni.',
    'already-exists': 'Podaci već postoje.',
    'resource-exhausted': 'Prekoračili ste limit zahteva.',
    'unavailable': 'Servis je trenutno nedostupan.',
    'deadline-exceeded': 'Operacija je predugo trajala.',
    'invalid-argument': 'Neispravni podaci.',
    'unauthenticated': 'Potrebna je autentifikacija.',
    'internal': 'Greška na serveru.',
    'unimplemented': 'Operacija nije implementirana.',
    'data-loss': 'Došlo je do gubitka podataka.',
    'failed-precondition': 'Operacija nije moguća u trenutnom stanju.',
    'aborted': 'Operacija je prekinuta.',
    'out-of-range': 'Vrednost je van dozvoljenog opsega.',
    'unavailable': 'Servis je nedostupan.',
    'unknown': 'Nepoznata greška.'
  };

  const message = errorMessages[error.code] || 'Došlo je do greške. Pokušajte ponovo.';
  throw new Error(message);
};

// Optimized collection operations
export const firebaseUtils = {
  // Get single document with error handling
  async getDocument(collectionName, docId) {
    try {
      const docRef = doc(db, collectionName, docId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      } else {
        return null;
      }
    } catch (error) {
      handleFirebaseError(error, 'getDocument');
    }
  },

  // Get multiple documents with error handling
  async getDocuments(collectionName, constraints = []) {
    try {
      let q = collection(db, collectionName);
      
      // Apply constraints (where, orderBy, limit)
      constraints.forEach(constraint => {
        if (constraint.type === 'where') {
          q = query(q, where(constraint.field, constraint.operator, constraint.value));
        } else if (constraint.type === 'orderBy') {
          q = query(q, orderBy(constraint.field, constraint.direction || 'asc'));
        } else if (constraint.type === 'limit') {
          q = query(q, limit(constraint.value));
        }
      });

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      handleFirebaseError(error, 'getDocuments');
    }
  },

  // Add document with error handling
  async addDocument(collectionName, data) {
    try {
      const docRef = await addDoc(collection(db, collectionName), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      handleFirebaseError(error, 'addDocument');
    }
  },

  // Update document with error handling
  async updateDocument(collectionName, docId, data) {
    try {
      const docRef = doc(db, collectionName, docId);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirebaseError(error, 'updateDocument');
    }
  },

  // Delete document with error handling
  async deleteDocument(collectionName, docId) {
    try {
      const docRef = doc(db, collectionName, docId);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirebaseError(error, 'deleteDocument');
    }
  },

  // Batch operations for multiple updates
  async batchOperation(operations) {
    try {
      const batch = writeBatch(db);
      
      for (const operation of operations) {
        const { type, collectionName, docId, field, value, data } = operation;
        
        if (type === 'delete' && field && value) {
          // Delete documents by field query (for related data)
          const q = query(collection(db, collectionName), where(field, "==", value));
          const snapshot = await getDocs(q);
          snapshot.forEach((doc) => {
            batch.delete(doc.ref);
          });
        } else if (type === 'delete' && docId) {
          // Delete specific document
          const docRef = doc(db, collectionName, docId);
          batch.delete(docRef);
        } else if (type === 'set' && docId && data) {
          batch.set(doc(db, collectionName, docId), { ...data, updatedAt: serverTimestamp() });
        } else if (type === 'update' && docId && data) {
          batch.update(doc(db, collectionName, docId), { ...data, updatedAt: serverTimestamp() });
        }
      }
      
      await batch.commit();
    } catch (error) {
      handleFirebaseError(error, 'batchOperation');
    }
  },

  // Real-time listener with cleanup
  subscribeToCollection(collectionName, callback, constraints = []) {
    try {
      let q = collection(db, collectionName);
      
      // Apply constraints
      constraints.forEach(constraint => {
        if (constraint.type === 'where') {
          q = query(q, where(constraint.field, constraint.operator, constraint.value));
        } else if (constraint.type === 'orderBy') {
          q = query(q, orderBy(constraint.field, constraint.direction || 'asc'));
        } else if (constraint.type === 'limit') {
          q = query(q, limit(constraint.value));
        }
      });

      const unsubscribe = onSnapshot(q, 
        (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          callback(data);
        },
        (error) => {
          console.error('Real-time listener error:', error);
          callback([]);
        }
      );

      return unsubscribe;
    } catch (error) {
      handleFirebaseError(error, 'subscribeToCollection');
      return () => {}; // Return empty cleanup function
    }
  },

  // Real-time listener for single document
  subscribeToDocument(collectionName, docId, callback) {
    try {
      const docRef = doc(db, collectionName, docId);
      
      const unsubscribe = onSnapshot(docRef, 
        (snapshot) => {
          if (snapshot.exists()) {
            callback({ id: snapshot.id, ...snapshot.data() });
          } else {
            callback(null);
          }
        },
        (error) => {
          console.error('Document listener error:', error);
          callback(null);
        }
      );

      return unsubscribe;
    } catch (error) {
      handleFirebaseError(error, 'subscribeToDocument');
      return () => {}; // Return empty cleanup function
    }
  }
};

// Validation utilities
export const validationUtils = {
  // Validate document data before saving
  validateDocument(data, requiredFields = []) {
    const errors = [];
    
    requiredFields.forEach(field => {
      if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
        errors.push(`Polje '${field}' je obavezno.`);
      }
    });

    if (errors.length > 0) {
      throw new Error(errors.join(' '));
    }
    
    return true;
  },

  // Sanitize data before saving
  sanitizeData(data) {
    const sanitized = {};
    
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        if (typeof data[key] === 'string') {
          sanitized[key] = data[key].trim();
        } else {
          sanitized[key] = data[key];
        }
      }
    });
    
    return sanitized;
  }
};

export default firebaseUtils; 
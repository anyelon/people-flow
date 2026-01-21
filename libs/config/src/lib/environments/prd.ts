/**
 * PRD Environment Configuration
 *
 * Configuration for production environment.
 * Uses real Firebase project and MongoDB Atlas.
 *
 * TODO: Update with actual Firebase project details and production URLs.
 */

import { Config, Environment } from '../types.js';

export const prdConfig: Config = {
  env: Environment.PRD,

  mongodb: {
    // Read from MONGODB_URI environment variable at runtime
    uri: process.env.MONGODB_URI || 'TBD - Set MONGODB_URI in environment',
    database: 'peopleflow-prod',
  },

  firebase: {
    projectId: 'TBD - Firebase project ID',
    useEmulator: false,
    client: {
      apiKey: 'TBD - Firebase API key',
      authDomain: 'TBD - Firebase auth domain',
      projectId: 'TBD - Firebase project ID',
      storageBucket: 'TBD - Firebase storage bucket',
      messagingSenderId: 'TBD - Firebase messaging sender ID',
      appId: 'TBD - Firebase app ID',
    },
  },

  urls: {
    web: 'TBD - Production web URL',
    admin: 'TBD - Production admin URL',
    api: 'TBD - Production API URL',
  },

  ports: {
    web: 443,
    admin: 443,
    api: 443,
    firebaseAuthEmulator: 0, // Not used in production
    firestoreEmulator: 0, // Not used in production
    mongodb: 27017,
  },
};

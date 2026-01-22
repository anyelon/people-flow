/**
 * DEV Environment Configuration
 *
 * Configuration for cloud development environment.
 * Uses real Firebase project and MongoDB Atlas.
 *
 * TODO: Update with actual Firebase project details and cloud URLs.
 */

import { Config, Environment } from '../types.js';

export const devConfig: Config = {
  env: Environment.DEV,

  mongodb: {
    // Read from MONGODB_URI environment variable at runtime
    uri: process.env.MONGODB_URI || 'TBD - Set MONGODB_URI in environment',
    database: 'peopleflow-dev',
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
    web: 'TBD - Cloud web URL',
    admin: 'TBD - Cloud admin URL',
    api: 'TBD - Cloud API URL',
  },

  ports: {
    web: 443,
    admin: 443,
    api: 443,
    firebaseAuthEmulator: 0, // Not used in cloud
    firestoreEmulator: 0, // Not used in cloud
    mongodb: 27017,
  },
};

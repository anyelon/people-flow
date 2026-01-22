/**
 * LOCAL Environment Configuration
 *
 * Configuration for local development on developer's laptop.
 * Uses Firebase Emulator and local MongoDB instance.
 */

import { Config, Environment } from '../types.js';

export const localConfig: Config = {
  env: Environment.LOCAL,

  mongodb: {
    uri: 'mongodb://localhost:27017',
    database: 'peopleflow-dev',
  },

  firebase: {
    projectId: 'demo-test-project',
    useEmulator: true,
    client: {
      apiKey: 'fake-api-key-for-emulator',
      authDomain: 'localhost',
      projectId: 'demo-test-project',
      storageBucket: 'demo-test-project.appspot.com',
      messagingSenderId: '123456789',
      appId: '1:123456789:web:abcdef',
    },
  },

  urls: {
    web: 'http://localhost:3000',
    admin: 'http://localhost:3001',
    api: 'http://localhost:3002',
  },

  ports: {
    web: 3000,
    admin: 3001,
    api: 3002,
    firebaseAuthEmulator: 9099,
    firestoreEmulator: 8080,
    mongodb: 27017,
  },
};

/*
  Send an FCM message to a web registration token.

  Prereqs:
  - Create a Firebase service account JSON and set:
      GOOGLE_APPLICATION_CREDENTIALS=path\to\service-account.json

  Usage examples:
    node send-fcm.js --token <TOKEN>
    node send-fcm.js --token <TOKEN> --title "Test" --body "Hello" --data "k1=v1,k2=v2"
*/

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    const name = key.slice(2);
    const val = argv[i + 1];
    if (val && !val.startsWith('--')) {
      args[name] = val;
      i++;
    } else {
      args[name] = true;
    }
  }
  return args;
}

function parseData(dataString) {
  if (!dataString) return undefined;
  // format: k1=v1,k2=v2
  const out = {};
  for (const part of dataString.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      out[trimmed] = '';
      continue;
    }
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (!k) continue;
    out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

function printHelp() {
  console.log(`\nFCM sender (firebase-admin)\n\n` +
`Required (choose one):\n  --topic <FCM_TOPIC>\n  --token <FCM_REGISTRATION_TOKEN>\n\nOptional:\n  --title <title>\n  --body <body>\n  --data "k1=v1,k2=v2"\n\nTopic subscription:\n  --subscribe --topic <FCM_TOPIC> --token <FCM_REGISTRATION_TOKEN>\n\nEnvironment:\n  GOOGLE_APPLICATION_CREDENTIALS=path\\to\\service-account.json\n\nExamples:\n  node send-fcm.js --topic infantguardian-alerts --title "Test" --body "Hello"\n  node send-fcm.js --subscribe --topic infantguardian-alerts --token <TOKEN>\n  node send-fcm.js --token <TOKEN> --title "(legacy)" --body "token send"\n`);
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help || args.h) {
    printHelp();
    process.exit(0);
  }

  const token = typeof args.token === 'string' ? args.token : undefined;
  const topic = typeof args.topic === 'string' ? args.topic : undefined;
  const subscribeMode = !!args.subscribe;

  if (subscribeMode) {
    if (!topic || !token) {
      console.error('Subscribe mode requires --topic and --token');
      printHelp();
      process.exit(2);
    }
  } else {
    if (!topic && !token) {
      console.error('Missing required --topic or --token');
      printHelp();
      process.exit(2);
    }
  }

  // Initialize admin once, prefer local service account file if present
  if (!admin.apps.length) {
    try {
      const secretsSaPath = path.join(__dirname, 'secrets', 'infantguardian-d495b-2a9ddd348be2.json');
      const defaultSaPath = path.join(__dirname, 'infantguardian-d495b-2a9ddd348be2.json');
      const saPath = fs.existsSync(secretsSaPath) ? secretsSaPath : defaultSaPath;
      if (fs.existsSync(saPath)) {
        const serviceAccount = require(saPath);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: serviceAccount.project_id
        });
        console.log('firebase-admin initialized using local service account file:', saPath);
      } else {
        if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
          console.error('Missing env var GOOGLE_APPLICATION_CREDENTIALS (path to service-account.json).');
          console.error('Either set the env var or place a service account JSON named infantguardian-d495b-2a9ddd348be2.json next to this script or in ./secrets/.');
          process.exit(2);
        }
        admin.initializeApp({ credential: admin.credential.applicationDefault() });
        console.log('firebase-admin initialized (applicationDefault)');
      }
    } catch (e) {
      console.error('Failed to initialize firebase-admin:', e && e.message ? e.message : e);
      process.exit(1);
    }
  }

  const title = typeof args.title === 'string' ? args.title : 'InfantGuardian Test';
  const body = typeof args.body === 'string' ? args.body : 'Hello from send-fcm.js';
  const data = parseData(typeof args.data === 'string' ? args.data : undefined);

  if (subscribeMode) {
    try {
      const response = await admin.messaging().subscribeToTopic([token], topic);
      console.log('Subscribed OK:', response);
      return;
    } catch (err) {
      console.error('Subscribe failed:', err && err.message ? err.message : err);
      if (err && err.errorInfo) {
        console.error('errorInfo:', err.errorInfo);
      }
      process.exit(1);
    }
  }

  const message = {
    notification: { title, body },
    data
  };

  if (topic) message.topic = topic;
  else message.token = token;

  try {
    const response = await admin.messaging().send(message);
    console.log('Sent OK:', response);
  } catch (err) {
    console.error('Send failed:', err && err.message ? err.message : err);
    if (err && err.errorInfo) {
      console.error('errorInfo:', err.errorInfo);
    }
    process.exit(1);
  }
}

main();

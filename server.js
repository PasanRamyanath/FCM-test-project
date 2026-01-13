// Minimal Express server to accept a send request and use firebase-admin to send FCM messages.
// Usage:
// 1) Install deps: npm install
// 2) Set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON path
// 3) Run: node server.js

const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DEFAULT_TOPIC = process.env.FCM_TOPIC || 'infantguardian-alerts';

function normalizeTopic(topic) {
  const t = (topic || '').trim();
  // FCM topic name rules: https://firebase.google.com/docs/cloud-messaging/android/topic-messaging
  // We keep validation simple and reject obviously invalid values.
  if (!t) return null;
  if (t.length > 900) return null;
  if (!/^[a-zA-Z0-9-_.~%]+$/.test(t)) return null;
  return t;
}

app.use(express.json());
// Allow requests from common local dev origins used in README
app.use(cors({ origin: ['http://127.0.0.1:5500', 'http://localhost:5500', 'http://127.0.0.1:5501', 'http://localhost:5501'] }));

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.warn('Warning: GOOGLE_APPLICATION_CREDENTIALS not set. Set it to your service-account.json path.');
}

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
        console.warn('Warning: GOOGLE_APPLICATION_CREDENTIALS not set; falling back to applicationDefault()');
      }
      admin.initializeApp({ credential: admin.credential.applicationDefault() });
      console.log('firebase-admin initialized (applicationDefault)');
    }
  } catch (e) {
    console.error('Failed to initialize firebase-admin:', e && e.message ? e.message : e);
  }
}

app.post('/send', async (req, res) => {
  const { token, title, body, data } = req.body || {};
  if (!token) return res.status(400).json({ error: 'Missing token' });

  const message = {
    token,
    notification: { title: title || 'InfantGuardian Test', body: body || 'Hello from server' },
    data: data || undefined
  };

  try {
    const r = await admin.messaging().send(message);
    return res.json({ ok: true, id: r });
  } catch (err) {
    console.error('Send failed:', err && err.message ? err.message : err);
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : String(err), info: err && err.errorInfo ? err.errorInfo : undefined });
  }
});

// Subscribe a registration token (web/mobile) to an FCM topic.
// Note: Web clients cannot subscribe themselves; the server does it using the token.
app.post('/subscribe', async (req, res) => {
  const { token, tokens, topic } = req.body || {};

  const t = normalizeTopic(topic) || DEFAULT_TOPIC;
  const tokenList = Array.isArray(tokens) ? tokens : (token ? [token] : []);
  const cleaned = tokenList.filter((x) => typeof x === 'string' && x.trim().length > 0);

  if (!cleaned.length) return res.status(400).json({ ok: false, error: 'Missing token(s)' });
  if (!t) return res.status(400).json({ ok: false, error: 'Invalid topic' });

  try {
    const r = await admin.messaging().subscribeToTopic(cleaned, t);
    return res.json({ ok: true, topic: t, result: r });
  } catch (err) {
    console.error('Subscribe failed:', err && err.message ? err.message : err);
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : String(err), info: err && err.errorInfo ? err.errorInfo : undefined });
  }
});

// Send a message to all devices subscribed to a topic.
app.post('/send-topic', async (req, res) => {
  const { topic, title, body, data } = req.body || {};
  const t = normalizeTopic(topic) || DEFAULT_TOPIC;
  if (!t) return res.status(400).json({ ok: false, error: 'Invalid topic' });

  const message = {
    topic: t,
    notification: { title: title || 'InfantGuardian Test', body: body || 'Hello from server' },
    data: data || undefined
  };

  try {
    const r = await admin.messaging().send(message);
    return res.json({ ok: true, topic: t, id: r });
  } catch (err) {
    console.error('Topic send failed:', err && err.message ? err.message : err);
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : String(err), info: err && err.errorInfo ? err.errorInfo : undefined });
  }
});

app.get('/', (req, res) => res.json({ ok: true, msg: 'FCM send endpoint active', defaultTopic: DEFAULT_TOPIC }));

app.listen(PORT, () => console.log(`FCM send server listening on http://127.0.0.1:${PORT}`));

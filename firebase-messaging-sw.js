importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');

// Load local, gitignored Firebase client config for the service worker
importScripts('secrets/firebase-config.js');

// Initialize Firebase in SW using self.firebaseConfig
if (typeof self !== 'undefined' && self.firebaseConfig) {
  try { firebase.initializeApp(self.firebaseConfig); }
  catch (e) { console.error('SW Firebase init failed', e); }
} else {
  console.error('Missing secrets/firebase-config.js or it does not expose self.firebaseConfig');
}

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const title = (payload.notification && payload.notification.title) || 'Background Message Title';
  const options = {
    body: (payload.notification && payload.notification.body) || 'Background message body',
    icon: 'data:,'
  };
  self.registration.showNotification(title, options);
});

importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');

// Firebase config (must match the app's config)
const firebaseConfig = {
  apiKey: "AIzaSyD6j9CZ_ute94jS05yDAmLuxN2hccILhEs",
  authDomain: "infantguardian-d495b.firebaseapp.com",
  projectId: "infantguardian-d495b",
  storageBucket: "infantguardian-d495b.appspot.com",
  messagingSenderId: "309621942434",
  appId: "1:309621942434:web:33737ad8f7cffa9c928ffb"
};

firebase.initializeApp(firebaseConfig);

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

/* eslint-disable no-restricted-globals */
// Superlingo Web Push & FCM Background Notification Service Worker

const SUPERLINGO_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBubK4ecZSp6gUUU1VSmUtGk87jRukXNRI',
  authDomain: 'gen-lang-client-0567877745.firebaseapp.com',
  projectId: 'gen-lang-client-0567877745',
  storageBucket: 'gen-lang-client-0567877745.firebasestorage.app',
  messagingSenderId: '677193685613',
  appId: '1:677193685613:web:3a31f597085caf020dbd64',
};
self.__SUPERLINGO_FIREBASE_CONFIG__ = SUPERLINGO_FIREBASE_CONFIG;

self.addEventListener('push', function (event) {
  let raw = {};
  try {
    if (event.data) {
      raw = event.data.json();
    }
  } catch {
    try {
      const text = event.data ? event.data.text() : '';
      raw = text ? { body: text } : {};
    } catch {
      raw = {};
    }
  }

  const fcmNotif = raw && typeof raw.notification === 'object' ? raw.notification : {};
  const dataPayload = raw && typeof raw.data === 'object' ? raw.data : raw || {};

  const title =
    (typeof raw.title === 'string' && raw.title.trim()) ||
    (typeof fcmNotif.title === 'string' && fcmNotif.title.trim()) ||
    (typeof dataPayload.title === 'string' && dataPayload.title.trim()) ||
    'Superlingo Club';

  const body =
    (typeof raw.body === 'string' && raw.body.trim()) ||
    (typeof fcmNotif.body === 'string' && fcmNotif.body.trim()) ||
    (typeof dataPayload.body === 'string' && dataPayload.body.trim()) ||
    'Ada pesan baru di Superlingo Club.';

  const targetUrl =
    (typeof raw.url === 'string' && raw.url.trim()) ||
    (typeof dataPayload.url === 'string' && dataPayload.url.trim()) ||
    (typeof dataPayload.link === 'string' && dataPayload.link.trim()) ||
    '/?tab=dashboard&club=group';

  const channelType =
    dataPayload.channelType === 'dm' || raw.channelType === 'dm' ? 'dm' : 'group';
  const peerUid =
    typeof dataPayload.peerUid === 'string'
      ? dataPayload.peerUid
      : typeof raw.peerUid === 'string'
        ? raw.peerUid
        : '';
  const peerName =
    typeof dataPayload.peerName === 'string'
      ? dataPayload.peerName
      : typeof raw.peerName === 'string'
        ? raw.peerName
        : '';
  const peerLang =
    typeof dataPayload.peerLang === 'string'
      ? dataPayload.peerLang
      : typeof raw.peerLang === 'string'
        ? raw.peerLang
        : '';
  const messageId =
    typeof dataPayload.messageId === 'string'
      ? dataPayload.messageId
      : typeof raw.messageId === 'string'
        ? raw.messageId
        : '';

  const tag =
    (typeof raw.tag === 'string' && raw.tag.trim()) ||
    (typeof dataPayload.tag === 'string' && dataPayload.tag.trim()) ||
    (messageId ? `superlingo-msg-${messageId}` : `superlingo-club-${channelType}`);

  const options = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
    renotify: false,
    data: {
      url: targetUrl,
      channelType,
      peerUid,
      peerName,
      peerLang,
      messageId,
    },
  };

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(function (clientList) {
        const hasVisibleFocusedApp = clientList.some(function (c) {
          return c.focused && c.visibilityState === 'visible';
        });
        if (hasVisibleFocusedApp && dataPayload.skipIfFocused === true) {
          return undefined;
        }
        return self.registration.showNotification(title, options);
      })
      .catch(function () {
        return self.registration.showNotification(title, options);
      })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();

  const notifData = (event.notification && event.notification.data) || {};
  const relativeTargetUrl =
    typeof notifData.url === 'string' && notifData.url.startsWith('/')
      ? notifData.url
      : '/?tab=dashboard&club=group';

  const absoluteTargetUrl = new URL(relativeTargetUrl, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(function (clientList) {
        for (let i = 0; i < clientList.length; i += 1) {
          const client = clientList[i];
          if (!client.url || !client.url.startsWith(self.location.origin)) {
            continue;
          }
          if (typeof client.focus === 'function') {
            return client.focus().then(function (focusedClient) {
              const target = focusedClient || client;
              try {
                target.postMessage({
                  type: 'SUPERLINGO_NAVIGATE_CLUB',
                  url: relativeTargetUrl,
                  channelType: notifData.channelType || 'group',
                  peerUid: notifData.peerUid || '',
                  peerName: notifData.peerName || '',
                  peerLang: notifData.peerLang || '',
                  messageId: notifData.messageId || '',
                });
              } catch {
                // fallback below if postMessage fails
              }
              return target;
            });
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(absoluteTargetUrl);
        }
        return undefined;
      })
  );
});

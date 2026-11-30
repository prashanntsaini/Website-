# Notification चालू करना

1. Firebase Console > Project settings > Cloud Messaging: "Firebase Cloud Messaging API (V1)" Enabled देखें। Web Push certificates में key pair बनाएँ।
2. push.js में वह public key VAPID_KEY में डालें।
3. Cloudflare में Worker बनाएँ और push-worker/worker.js का code डालकर Deploy करें।
4. Worker के Settings > Variables and Secrets:
   - SERVICE_ACCOUNT (Secret): Firebase > Service accounts से मिली पूरी JSON
   - API_KEY (Secret): auth.js वाली apiKey
   - SITE: आपकी site का पता, जैसे https://example.com (आख़िर में / नहीं)
5. Worker का address push.js के WORKER_URL में डालें और site upload करें।
6. दो phone पर Settings > "Notification चालू करें"। site बंद करके message भेजकर जाँचें।

**Service account JSON कभी ZIP, GitHub या chat में न डालें।**

सीमाएँ: सिर्फ़ chat message (call नहीं); mute की हुई chat का भी notification आएगा; एक user के 2 devices और group के 20 लोगों तक; iPhone पर site को Home Screen पर जोड़ना पड़ता है।

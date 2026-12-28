/* Firebase configuration — intentionally EMPTY for now.
 *
 * Price alerts currently live in the visitor's browser (localStorage),
 * so the site works with no backend at all.
 *
 * When you are ready to sync alerts across devices:
 *   1. Create a NEW Google account for «حوّلت بكام؟» (separate from
 *      Menouf 360, so its Firestore reads never touch Menouf's quota).
 *   2. Create a Firebase project on that account and register a Web app.
 *   3. Paste the config object Firebase gives you below, replacing null.
 *   4. Follow the Firestore steps in README.md.
 *
 * Never paste a service-account key or any private secret here —
 * the web config below is the public one Firebase shows for web apps.
 */
window.HB_FIREBASE_CONFIG = null;

// Example shape (fill with YOUR project's values, do not invent):
// window.HB_FIREBASE_CONFIG = {
//   apiKey: "…",
//   authDomain: "your-project.firebaseapp.com",
//   projectId: "your-project",
//   storageBucket: "your-project.appspot.com",
//   messagingSenderId: "…",
//   appId: "…"
// };

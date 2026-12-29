# Nissi Aluminium Works – Android Sales Application

This folder (`android-app/`) is a **separate Capacitor Android application** exclusively for **Shop Owners / Sales Management** (Customers, Quotations, PDFs, Invoices, Payments, Outstanding Balances, WhatsApp Delivery, Feedback, Reports, and Settings).

The **Super Admin Console** remains strictly on the **Web Application** (`frontend/`).

---

## Performance Optimizations Built In
1. **Route Code-Splitting (`React.lazy` + `<Suspense>`) & Vite `manualChunks`**: Small initial JS payload so Android WebView boots quickly.
2. **Backend Cold-Start Warmup + Auto-Retry**: Pings `/api/v1/public/health` on launch so Render wakes up before login, and automatically retries transient `502`/`503` drops.
3. **Smart Short-Lived GET Cache (`20s` TTL)**: Instant tab navigation back to Dashboard/Customers/Quotations/Invoices, automatically invalidated on any save/create/update/payment/logout so balances are never stale.
4. **Backend HTTP Gzip Compression & HTTP/2**: Shrinks API JSON responses over mobile 4G/5G networks.
5. **Native Android File Share & WhatsApp Launcher**: Uses `@capacitor/filesystem`, `@capacitor/share`, and `@capacitor/browser` so PDFs share directly to WhatsApp/Drive/Print and `wa.me` links open native WhatsApp directly.

---

## How to Get the Android `.apk`

### Option 1: Download from GitHub Actions (No Android Studio Needed)
1. Push to GitHub (`main` branch).
2. Open your GitHub repo -> **Actions** -> **Build Nissi Aluminium Sales Android APK**.
3. Click the latest workflow run (or click **Run workflow**) -> download **`NissiAluminiumSales-debug-apk`** (`app-debug.apk`) and install it on any Android phone.

### Option 2: Build Locally in Android Studio
```powershell
cd android-app
npm install
npm run build
npx cap add android   # first time only
npx cap sync android
npx cap open android  # opens Android Studio -> Build -> Build APK(s)
```

### Option 3: Instant Install via Android Chrome (PWA)
Open the Shop Mobile App hosted URL in Chrome on Android and tap **Add to Home screen / Install app** — Service Worker (`sw.js`) caches the app shell for fast launches.

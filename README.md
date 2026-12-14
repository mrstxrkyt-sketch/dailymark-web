# DailyMark 5 · Static site

Open START-HERE.html locally for the setup wizard and matching SQL. Upload this directory's contents to your frontend repository. On Render choose Static Site, leave Root Directory empty, use build command `npm install && npm run build` and publish directory `public`. Set **API_URL** to the HTTPS API origin. No secrets belong here. Node 24 builds a locally served Supabase client and generates public/config.js. The separate API repository owns authentication verification and storage.

The local preview works by opening public/index.html and continuing as a guest. Once hosted, sign in through the same browser for email confirmation and reset links. The web calendar caches the current account locally for offline use. Guest and desktop data remain separate. In Options export a backup before replacing an existing calendar. Only the hosted signed-in site supports scheduled Web Push.

The downloads are unsigned preview builds. Test them before launching publicly. The Mac download contains a portable HTML edition and optional Swift source. No APK is required.

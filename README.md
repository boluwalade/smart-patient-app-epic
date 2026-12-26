# SMART patient app for Epic

A patient logs in with their Epic MyChart account and sees their own details, medications, laboratory results and vitals. It uses the SMART on FHIR standalone launch and Epic's sandbox.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173 and choose **Log in with MyChart**. Epic lists [sandbox test patients](https://fhir.epic.com/Documentation?docId=testpatients) that you can log in as. Never use a real MyChart account with the sandbox.

The address has to match a redirect URI of the app on [Epic on FHIR](https://fhir.epic.com/Developer/Apps), so keep port 5173.

## How it fits together

| File | What it does |
|---|---|
| `src/lib/config.ts` | Epic addresses and the app's client ID |
| `src/lib/auth.ts` | Login, with PKCE and a one-time state value |
| `src/lib/fhir.ts` | Requests to Epic, including results with several pages |
| `src/lib/records.ts` | Turns FHIR resources into what the page shows |
| `src/lib/record.ts` | Loads each part of the record |
| `src/lib/components/` | The pages: overview, medications, labs and vitals |

The login is kept only in the browser tab. It ends when the tab is closed, when the patient logs out, or when Epic's access token expires.

Pages are in the address, such as `#labs` or `#vitals/weight`, so the back button works.

## Check it

```bash
npm test
npm run check
npm run build
```

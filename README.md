# Folio - Your finances, in perspective

Folio is an AI-powered personal expense management web application designed to automate the extraction, recording, organization and analysis of financial transactions. It enables users to upload invoices and receipts, extract structured financial information, verify the extracted data, and maintain a centralized digital ledger.

## Clerk authentication

To enable login, create `.env.local` and set `VITE_CLERK_PUBLISHABLE_KEY` to the publishable key from your Clerk application. Restart the dev server after setting it. Use a publishable key in the frontend and keep Clerk secret keys server-side.

Folio opens in guest mode until the user chooses **Log In**. Signing out returns to the guest Overview. Guest transactions and preferences use their own browser storage. If no guest ledger exists, Folio can load the pre-Clerk ledger from this browser. Signed-in accounts use separate storage keyed by Clerk user ID.

For a static deployment, serve Folio's `index.html` for `/sign-in` and `/sign-up` so Clerk can return to those routes.

## Bill scanning

Bill scanning runs on-device by default. To use a deployed scanner, set `VITE_SCAN_API_URL=/api/scan` before starting or building the frontend. Folio sends the document as the `file` field of a multipart POST. The API should respond after extraction is complete with a JSON object containing the extracted `merchant`, `date` (YYYY-MM-DD), `category`, `invoice`, and `amount` fields. Folio opens the editable review form when that response arrives.

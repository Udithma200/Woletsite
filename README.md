# UDITH STORE — Demo Wallet Upgrade

This project preserves the existing Netlify static store and its Netlify Functions / Netlify Blobs product-data API, and adds a **browser-local demo customer and wallet flow**.

## Included
- Existing product catalogue, categories, contact links and admin product editor.
- Updated purple / violet / cyan visual accents.
- Customer registration and login (name, WhatsApp number, 4-digit demo PIN).
- Customer ID and demo dashboard.
- Demo deposit requests.
- Admin-side demo deposit approve / reject.
- Demo wallet balance and transaction history.
- Demo wallet checkout for existing product package rows.
- Demo order history.
- Admin demo customer block / unblock and balance adjustment.

## Important: demo only
The demo customer accounts, wallet balances, demo deposits, demo transactions and demo orders are stored in a shared Netlify Blobs store on the website server. Customers can log in from another phone or browser using the same WhatsApp number and demo PIN and see the same demo balance. The login token is stored in the browser only; the account and balance are stored centrally. Accounts created in the earlier browser-local version are not automatically migrated; register a new demo account after deploying this update.

Do not collect real payment slips, real customer PINs, banking credentials, OTPs or card details with this demo. Demo deposit approval only adds sample test balance. The wallet must not be used for real-money purchases.

This remains DEMO ONLY. Netlify Blobs does not provide the transactional locking required for a real-money wallet; concurrent changes may conflict. Do not use it for real payments or real customer funds. A production wallet needs a transactional database with atomic balance changes, stronger session and abuse protections, and secured receipt storage. Set both `ADMIN_PASSWORD` and a long random `SESSION_SECRET` in Netlify environment variables.

## Deploy to the existing Netlify site
1. Extract this ZIP.
2. Open the inner `ff-store` folder.
3. Upload the **contents** of that folder to the root of the GitHub repository connected to your existing Netlify site, replacing the matching files.
4. Commit the changes.
5. Wait for Netlify to publish the deployment.

The existing Admin panel remains at `/admin.html`. The existing Netlify Function uses `ADMIN_PASSWORD`; set it in Netlify environment variables if it is not already configured. Never put the password in source code.

## Demo walkthrough
1. Open the public site over HTTPS.
2. Select **My Account** and create a demo account.
3. Submit a demo deposit request from the customer dashboard.
4. In the same browser and device, open `/admin.html` and sign in with the existing admin password.
5. Use **Shared Demo Wallet & Customers** to approve the demo deposit.
6. On another phone or browser, open the public site and log in with the same WhatsApp number and demo PIN. The same demo wallet balance should appear.
7. Use **Buy with Demo Wallet** on a product package; the updated balance and order appear after refreshing or logging in again.

Admin login and the existing product catalogue continue to use the existing Netlify API. Demo customer/wallet data is stored centrally in Netlify Blobs so it is shared across devices.

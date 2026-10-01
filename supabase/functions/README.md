# Egyptian Payment Gateways & Edge Functions Guide

This project includes production-ready Supabase Edge Functions for Egyptian payment processing, primarily featuring **Paymob (Accept)** with a modular architecture that easily swaps with **Fawry Pay** or **Kashier**.

---

## 1. Paymob (Accept) Setup & Secrets

### Step A: Required Supabase Edge Function Secrets
Set these secrets in your Supabase project dashboard (**Project Settings > Edge Functions > Secrets**) or via the Supabase CLI:

| Secret Name | Description | Example / Location in Paymob |
|---|---|---|
| `PAYMOB_API_KEY` | Paymob Account API Key | Found in Paymob Dashboard > Settings > Account Info > API Key |
| `PAYMOB_INTEGRATION_ID_CARD` | Online Card Integration ID | Found in Paymob Dashboard > Developers > Payment Integrations (Card) |
| `PAYMOB_INTEGRATION_ID_WALLET` | Mobile Wallets Integration ID | Found in Paymob Dashboard > Developers > Payment Integrations (Mobile Wallet) |
| `PAYMOB_HMAC_SECRET` | Secret key used to verify HMAC SHA-512 webhook | Found in Paymob Dashboard > Settings > Account Info > HMAC Secret |
| `PAYMOB_IFRAME_ID` | Standard Paymob Iframe ID | Found in Paymob Dashboard > Developers > Iframes (e.g. `778899`) |

### Step B: Configure Webhook in Paymob Dashboard
1. Go to **Paymob Dashboard > Developers > Payment Integrations**.
2. Click **Edit** on your Card and Mobile Wallet integrations.
3. In **Transaction processed callback** and **Transaction response callback**, enter:
   `https://<YOUR_SUPABASE_PROJECT_REF>.functions.supabase.co/paymob-webhook`
4. Set the HTTP method to `POST`.

### Step C: Test Cards (Sandbox)
- **Visa / Mastercard (3D Secure)**:
  - Card Number: `5123 4567 8901 2346`
  - Exp Date: Any future date (e.g., `12/28`)
  - CVV: `123`
  - OTP: `1234` or any 4 digits
- **Meeza Card**:
  - Test Meeza card provided in Paymob sandbox docs.
- **Mobile Wallets (Vodafone Cash / Orange / Etisalat / WE)**:
  - Test Wallet number: `01010101010`
  - Test PIN: `123456`

---

## 2. Swapping In Fawry Pay or Kashier

The codebase separates payment initiation and webhook verification into clean isolated modules:
- To swap to **Fawry Pay**:
  1. In `paymob-initiate`, replace the token call with `https://atfawry.com/fawrypay-api/api/payments/init`.
  2. In `paymob-webhook`, verify Fawry's SHA-256 signature (`hash(merchantCode + referenceNumber + returnUrl...)`).
- To swap to **Kashier**:
  1. Generate the Kashier payment hash using `crypto.subtle.sign` and redirect to `https://checkout.kashier.io/`.
  2. Verify Kashier webhook signature from header `x-kashier-signature`.

---

## 3. Manual Wallets (Vodafone Cash & InstaPay)

Manual payments do **not** require any third-party gateway contract:
- Receiver phone numbers and InstaPay handles are dynamically managed in the `app_settings` database table:
  - `vodafone_cash_number`: e.g. `"01023456789"`
  - `instapay_handle`: e.g. `"tajmahal@instapay"`
  - `payment_methods`: JSON object toggling each method on or off.
- Customer payment receipts are stored securely in the Supabase Storage bucket `payment-receipts` and reviewed by restaurant admins.

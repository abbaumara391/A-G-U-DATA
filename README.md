# A G U DATA — Flutter VTU starter

Owner: Umar Mohammed  
Brand: premium green + dark blue  
Mode: DEMO ONLY — no live VTU provider or payment integration is connected.

## What is included
- Flutter Android app shell
- Dashboard with Data, Airtime, E-PINs, Electricity, Cable TV and Airtime-to-Cash
- Demo-only purchase request form
- Local demo transaction history
- Explicit DEMO status labels
- Admin dashboard is not included yet; it belongs in the next build phase.

## Requirements
- Flutter SDK (stable)
- Android Studio and Android SDK
- An Android device with USB debugging enabled or an Android emulator

Official setup: https://docs.flutter.dev/platform-integration/android/setup

## Run
1. Install Flutter and Android Studio.
2. Open a terminal in this folder.
3. Run `flutter create . --platforms android`
4. Run `flutter pub get`
5. Run `flutter run`

To create an APK after testing:
`flutter build apk --debug`

This starter does not contain provider credentials, a payment gateway, a real wallet ledger,
or live money movement. Never label demo transactions as successful live transactions.

## Next production phases
1. Supabase Auth + database + Row Level Security.
2. Server-side transaction creation, idempotency and immutable ledger.
3. VTU provider sandbox/test integration, if offered; otherwise controlled provider testing
   without real customer money.
4. Payment gateway test mode and verified signed webhooks.
5. Admin dashboard with MFA, roles and audit log.
6. Airtime conversion provider agreement and fraud review. Data-to-cash only if a legitimate
   provider/resale partner supports it.
7. Security review, reconciliation tests and live launch checklist.

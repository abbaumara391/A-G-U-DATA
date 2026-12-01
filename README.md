# A G U DATA

Buy digital services with your A G U DATA credit balance.

A G U DATA is a digital services platform project. Customers add credit to their account and spend it on services inside the platform.

## How credit works

- Credit is added to your account balance.
- Credit can only be spent on eligible A G U DATA services.
- Credit cannot be withdrawn to a bank account or mobile money account.
- Credit cannot be transferred to other users.
- Credit is not a currency, coin or stored-value product.

## Planned services

- Airtime
- Data bundles
- Electricity payments
- Cable television
- Educational examination PINs
- Gift cards

## Account features

- Account registration and secure login
- Customer profile
- Credit balance dashboard
- Transaction history

## Current development status

Built so far:

- Responsive website interface
- Supabase authentication
- Customer registration and login
- Credit balance database connection
- Transaction history interface
- Service listing interface
- Progressive Web App foundation
- Public pages: Terms, Privacy Policy, Refund Policy, Contact

IMPORTANT: The platform is under development. Services are listed as planned and are not yet available. Online payment processing is not active until the payment provider has approved the business and the integration is complete. Do not send money to this platform.

## Project files

| File | Purpose |
|------|---------|
| index.html | Main application interface |
| styles.css | Website design |
| app.js | Application logic |
| config.js | Supabase browser configuration |
| terms.html | Terms of Service |
| privacy.html | Privacy Policy |
| refunds.html | Refund Policy |
| contact.html | Contact page |
| manifest.json | Progressive Web App settings |
| sw.js | Service worker (offline cache) |
| README.md | Project documentation |

## Technology

- HTML
- CSS
- JavaScript
- Supabase
- GitHub Pages

## Deployment (GitHub Pages)

1. Open the repository Settings.
2. Open Pages.
3. Select Deploy from a branch.
4. Select the main branch and the root folder.
5. Save and wait for GitHub Pages to publish the site.

## Supabase configuration

In Supabase, open Authentication, then URL Configuration:

1. Set the Site URL to your published GitHub Pages address.
2. Add the same address to Redirect URLs.
3. Test registration, email confirmation and login.

## Security

The Supabase publishable key is intended for browser use.

Never expose:

- Supabase service-role keys
- Database passwords
- Secret API keys
- Payment provider secret keys

All credit changes must go through trusted server-side functions and be recorded in a secure ledger. The database must not allow withdrawals or user-to-user transfers of credit.

## Contact

See contact.html for official support details.

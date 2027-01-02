# Programme registration

Public page: `/form`. Admin section: `/admin#form` (existing admin sign-in).

The catalogue in `src/lib/registration.ts` preserves the 40 product choices,
prices, token amounts and session mappings from the public form linked in
`reports/zoho-form-audit.md`, read on 2 January 2027. Volunteer is a separate
application route. Update this catalogue when new dates/prices are approved.
Products awaiting dates and sessions whose end date has passed cannot register.
The shared Levels 7–9 session mapping is retained and explicitly described.
State/province and city are free text for all countries, avoiding incomplete
dependent geographic dropdowns. Indian PIN codes require six numeric digits.

The main registrant must be 18+. Up to three dependents are supported; larger
groups are directed to the team. Minors may reuse the guardian's email/phone.
Headcount and INR fees come from the selected attendees and server catalogue.
Photo IDs and seat preferences are required only for in-person adult attendees;
minor dependents have a seat preference but no mandatory ID.

This version **captures registration requests and payment preferences**. It
does not collect payments, reserve seats, send email/reminders or write to Zoho
CRM. It never marks a payment paid or promises an automated joining link.
Confirmation and the timing of payment are handled by the team. Admin follow-up
status is distinct from payment status. Marketing consent is optional and starts
unchecked; booking contact and policy acceptance are required.

## Storage and deployment

Apply `db/migrations/0002_registration_forms.sql` with `npm.cmd run db:migrate`.
The deployment workflow applies pending migrations before deployment. Docker's
`db/init.sql` also includes the new tables for fresh databases.

PostgreSQL stores each submission and its private ID file bytes transactionally.
List responses do not include file contents. Downloads and listing/updating
records require admin authentication. Uploads are bounded to four files up to
1 MB each; extension, MIME and content signatures must match JPG/PNG/PDF.
Downloads use attachment and no-store headers. No malware scan is claimed.

When no database is configured in development, individual files under the ignored
`data/registration-forms/` directory provide local persistence. Production fails
closed without PostgreSQL; a database failure never silently writes to local
ephemeral storage. Include the new tables in private database backups and the
application's data-retention procedures.

Admin supports paginated search, status filters, all submitted details, private
ID downloads, internal notes, follow-up statuses and CSV export of all matching
results (including dependent details). CSV cells are protected against formula
execution. Submission timestamps and same-origin UTM source, medium and campaign
are recorded and included in details and export; internal CRM configuration text
is not rendered to registrants. Public retries use a random per-form idempotency key.

Run `npm.cmd run test:registration`, `npm.cmd run typecheck` and `npm.cmd run lint`.

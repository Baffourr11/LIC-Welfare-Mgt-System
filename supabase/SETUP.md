# Supabase Setup

## 1. Create a Supabase project

Create a project in the church's Supabase organization and choose a database password. Store that password in the church password manager; this Next.js app does not need the database password.

In **Project Settings → API**, copy the Project URL and the publishable key (or legacy anon key).

## 2. Configure local environment

Create `.env.local` in the project root using `.env.example` as a template, then add the Project URL and publishable/anon key. Do not commit `.env.local` or share its contents in chat.

`SUPABASE_SERVICE_ROLE_KEY` is optional for sign-in, member registration, and member dashboards. Add it only if administrators will create active member accounts from the Members page. Use the service-role secret from the Supabase API settings; never prefix it with `NEXT_PUBLIC_` or expose it in browser code.

`NEXT_PUBLIC_SITE_URL` is an optional fallback for auth redirects. The app uses the current request origin when available; set this variable to the app's origin if the request origin is unavailable.

Restart the Next.js development server after changing environment variables.

## 3. Create the database schema

For a new, empty project, open **SQL Editor** and run these files in order:

1. `supabase/migrations/202612010001_initial_schema.sql`
2. `supabase/migrations/202612020001_member_approval.sql`
3. `supabase/migrations/202612030001_operations_workspace.sql`
4. `supabase/migrations/202612040001_member_self_access.sql`
5. `supabase/migrations/202612050001_paystack_payments.sql`
6. `supabase/migrations/202612050002_fix_contribution_cycle_advance_reference.sql`

These migrations create the welfare tables, auth profile/member creation trigger, roles, permissions, row-level security policies, payment functions, and operational workflows for assistance, expenses, notifications, settings, and transport management. The fourth migration makes new accounts active immediately and activates existing pending accounts; member registration no longer requires admin approval. The fifth migration adds secure Paystack transaction intents and verified-payment ledger posting. The sixth fixes contribution-cycle generation for existing databases. Do not run the initial schema against a database that already contains these objects; it is not an import or repeatable migration. Later migrations are safe to apply to the existing schema.

## 4. Bootstrap the first administrator

Register the administrator's account from the app first. If email confirmation is enabled, confirm the email. Then open the SQL Editor for the correct Supabase project and run this block. It is prefilled with `nigeladjei20@gmail.com`; change that address only if the administrator registered with a different email. If the account was registered before the migrations, this block also creates its missing profile and member records from the Auth account metadata.

```sql
do $$
declare
  admin_user_id uuid;
  super_admin_role_id uuid;
  admin_email constant text := lower(btrim('nigeladjei20@gmail.com'));
begin
  select id into admin_user_id
  from auth.users
  where lower(email) = admin_email; 

  if admin_user_id is null then
    raise exception 'No Supabase Auth user found for %. Register and confirm this email first.', admin_email;
  end if;

  select id into super_admin_role_id
  from public.roles
  where key = 'super_admin';

  if super_admin_role_id is null then
    raise exception 'The super_admin role was not found. Run both database migrations first.';
  end if;

  insert into public.profiles (id, full_name, phone, status)
  select
    id,
    coalesce(nullif(btrim(raw_user_meta_data ->> 'full_name'), ''), split_part(email, '@', 1)),
    nullif(btrim(raw_user_meta_data ->> 'phone'), ''),
    'active'
  from auth.users
  where id = admin_user_id
  on conflict (id) do update
    set status = 'active', updated_at = now();

  insert into public.members (profile_id, membership_number, approved_by, approved_at)
  values (
    admin_user_id,
    'LIC-' || lpad(nextval('public.membership_number_seq')::text, 5, '0'),
    admin_user_id,
    now()
  )
  on conflict (profile_id) do update
    set approved_by = excluded.approved_by, approved_at = excluded.approved_at;

  insert into public.user_roles (user_id, role_id, assigned_by)
  values (admin_user_id, super_admin_role_id, admin_user_id)
  on conflict (user_id, role_id) do nothing;

  raise notice 'Administrator access is ready for %.', admin_email;
end $$;
```

The SQL Editor should report success and show the notice. Sign out and sign in again; the account should enter the admin dashboard. The block is safe to rerun for this same account if needed. Use the Members page to view accounts or create active member accounts.

## 5. Enable Google sign-in

Use the standard web OAuth flow; One Tap and Android/Chrome client IDs are not needed for this web app.

1. In Google Cloud Console, configure the OAuth consent screen and create an OAuth client ID of type **Web application**.
2. In that client's **Authorized redirect URIs**, add the exact **Callback URL (for OAuth)** displayed on the Supabase Google provider settings page. It typically looks like `https://<project-ref>.supabase.co/auth/v1/callback`. This is Google's redirect back to Supabase; do not use the app's `/auth/callback` route for this field.
3. Copy the Google **Client ID** and **Client secret** into the matching fields in **Supabase → Authentication → Providers → Google**, then enable the provider. For this web-only app, enter one Web client ID; leave **Skip nonce checks** and **Allow users without an email** off.
4. In **Supabase → Authentication → URL Configuration**, set **Site URL** to the app origin used for development (usually `http://localhost:3000`). Add the app's own callback URL (for example `http://localhost:3000/auth/callback`) to the allowed redirect URLs. Add the production app callback URL (`https://<your-app-domain>/auth/callback`) before launch. If the dev server uses another port, allow that origin and callback too.

The two callback URLs serve different purposes: Google Cloud uses Supabase's displayed `/auth/v1/callback`; Supabase's redirect allowlist uses this app's `/auth/callback`. After saving, test both account creation and sign-in from the app. Keep the Google client secret private and enter it only in the Supabase dashboard.

## Information needed to connect the live project

- Supabase Project URL.
- Supabase publishable key or legacy anon key.
- Service-role secret only if the admin-created-member feature is required.
- The first administrator's sign-in email, for the one-time role bootstrap.
- Production app URL when the site is deployed, for auth redirects.
- Google OAuth client ID and secret, if Google sign-in is enabled.
- Paystack secret key, entered only as the server-side `PAYSTACK_SECRET_KEY` environment variable.

## 6. Enable Paystack payments

The member payment page uses Paystack's hosted checkout in Ghana cedis (GHS). No Paystack keys are present in the repository. After creating a Paystack account and configuring the account's supported payment channels:

1. Apply `202612050001_paystack_payments.sql` to the existing Supabase database.
2. Set `PAYSTACK_SECRET_KEY` in the local server environment and production deployment environment. Never prefix it with `NEXT_PUBLIC_` or expose it in browser code.
3. Ensure `SUPABASE_SERVICE_ROLE_KEY` is configured server-side. The Paystack integration uses it only on the server to save verified payment intents and post them to the ledger.
4. In the Paystack dashboard, add this webhook URL: `https://<your-app-domain>/api/payments/paystack/webhook`. For local testing, use a secure tunnel to expose the local app and register that HTTPS URL.
5. Deploy or restart the app. A member can then start checkout from **Make a payment**. Paystack's return URL is generated by the app; the webhook covers delayed and asynchronous confirmation.

The app verifies every transaction directly with Paystack, checks the reference, amount, and currency against the saved intent, and posts it to the ledger only once. Staff can continue recording offline cash, mobile-money, and bank payments from the admin payment page.

Do not send secret keys or the database password in chat. Put keys directly into the ignored `.env.local` file on the deployment or development machine. Existing member data can be imported separately after agreeing on a CSV format and confirming which balances/history need migration.
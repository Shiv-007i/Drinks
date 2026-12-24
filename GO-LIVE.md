# Putting Fizz Club online

**Right now the live site is a showcase:** https://drinks-drab.vercel.app. The whole journey works, from joining to the back office at `/admin.html`, but `src/demo.js` keeps it in each visitor's own browser. Nothing is sent to a database. Every push to `main` updates it.

The steps below are only for opening the real shop later. When they are done, add `SHOP` = `open` to Vercel's environment variables and redeploy.

Vercel shows the site. Supabase keeps accounts and preorders. Brevo sends the emails.
Do the steps in order. Menu names can change a little over time.

Never put these in Vercel, in the code or in a chat: the database password, any key called "secret" or "service_role", the Brevo keys.

## 1. Supabase: the database

1. Sign up at https://supabase.com and create a project called `fizz-club`. Save the database password somewhere safe.
2. In this folder, run these one at a time. The first opens your browser to log in. The project ref is the random word in your project's web address.

   ```
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

   `db push` creates the tables and rules. It does not run `supabase/seed.sql`. Never add `--include-seed` and never run that file on the live project: it holds a public test password.
3. Under Authentication, set the minimum password length to 8 and leave "Confirm email" on.
4. From the project's API settings, copy the **Project URL** and the **publishable** key.

## 2. Vercel: the site

1. Sign up at https://vercel.com with GitHub, choose Add New > Project and import `Drinks`.
2. Before pressing Deploy, add two environment variables:
   - `VITE_SUPABASE_URL`: the Project URL, with no slash at the end
   - `VITE_SUPABASE_KEY`: the publishable key
3. Deploy. If a key is missing or is a secret one, the build stops and says so.
4. Copy the site's address. In Supabase, under Authentication > URL Configuration, paste it as the **Site URL**. Links in emails go there.

From then on, every push to `main` updates the live site by itself.

## 3. Brevo: emails

Until this is done, only people in your own Supabase team can join, because nobody else gets the confirmation email.

1. Sign up at https://www.brevo.com and add a sender. Without your own domain the emails can arrive from a brevosend.com address and may land in spam. Your own domain fixes that.
2. In Supabase's email settings, turn on custom SMTP: host `smtp-relay.brevo.com`, port `587`, with the login and SMTP key from Brevo.
3. For preorder emails, create an **API key** in Brevo (it is different from the SMTP key). In Supabase's SQL Editor, run:

   ```sql
   insert into private.mail (url, auth_header, from_email)
   values ('https://api.brevo.com/v3/smtp/email', 'YOUR_BREVO_API_KEY', 'YOUR_SENDER_EMAIL');
   ```

## 4. Your back office login

Join on the live site like a customer and confirm your email. Then run this in the SQL Editor:

```sql
insert into private.admins select id from auth.users where email = 'YOUR_EMAIL';
```

The back office is at `/admin.html`.

## 5. Try it once

Join with a second email, place a preorder, change its status in the back office, check that both emails arrive, reset the password, then delete that account.

## Good to know

- Vercel's free plan is for personal, non-commercial sites. A demo fits. Move to a paid plan, or another host, before selling anything.
- Supabase pauses free projects after about a week with little use. The film keeps working, but the shop says it is closed until you restore the project.
- Prices ($18.00) are placeholders, in the `flavors` table.

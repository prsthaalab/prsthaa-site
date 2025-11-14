Prsthaa - Minimal React site with Netlify Functions and Supabase helpers
-----------------------------------------------------------------------

This ZIP contains a minimal React app (single-file App) plus Netlify Functions for:
 - create-signed-url (uploads)
 - create-order (saves order record)

How to use (simple):
1. Upload this project to a new GitHub repository (or push from your machine).
2. In Supabase:
   - Create a project and a private Storage bucket named `uploads`.
   - In SQL editor, create an `orders` table (example provided in earlier chat).
   - Copy SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.

3. In Netlify:
   - Create a new site -> Import from Git -> select this repo.
   - Set environment variables in Site Settings -> Build & deploy -> Environment:
     REACT_APP_SUPABASE_URL
     REACT_APP_SUPABASE_ANON_KEY
     SUPABASE_SERVICE_ROLE_KEY

4. Deploy. Test uploading a file via the site and placing an order.

Note: this is a starter UI. For production, secure keys, payment (Stripe), and domain settings are recommended.

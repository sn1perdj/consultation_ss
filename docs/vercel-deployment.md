# Production deployment through GitHub Actions

The workflow in `.github/workflows/deploy-vercel.yml` deploys pushes to `main`.
It can also be run manually from GitHub Actions on `main`. Type checking, lint,
and the production build must succeed before deployment. Production deployments
run sequentially to avoid overlapping releases. After a successful build, pending
SQL migrations run before deployment; a migration failure stops deployment.

For new tables or columns, commit a new numbered SQL file in `db/migrations/`
with the application changes. See [the migration guide](../db/migrations/README.md).
The migration step uses the production `DATABASE_URL` downloaded from Vercel;
no additional GitHub secret is needed. Editing `db/init.sql` alone does not apply
schema changes to production.

## One-time setup

1. Open the existing [Vercel project](https://vercel.com/shiva-4b2d/consultation-ss).
   Confirm its framework preset is Next.js, its root directory is the repository
   root, and its Node.js version is 24.x to match the workflow.
2. Create a [Vercel access token](https://vercel.com/account/tokens) with access
   to this project in the `shiva-4b2d` team. Store it directly in GitHub; do not
   commit it or paste it into chat.
3. Link the local checkout to the existing project:

   ```powershell
   npx vercel@latest link --scope shiva-4b2d --project consultation-ss
   ```

   Sign in if prompted. Read `orgId` and `projectId` from the generated
   `.vercel/project.json`. This directory is already ignored by Git.
4. In [GitHub Actions repository secrets](https://github.com/sn1perdj/consultation_ss/settings/secrets/actions),
   add these repository secrets:

   | Secret | Value |
   | --- | --- |
   | `VERCEL_TOKEN` | The access token from step 2 |
   | `VERCEL_ORG_ID` | The exact `orgId` from `.vercel/project.json` |
   | `VERCEL_PROJECT_ID` | The exact `projectId` from `.vercel/project.json` |

   The team slug and project name are not substitutes for these IDs.
5. Configure the application's required production environment variables in
   Vercel Project Settings. The workflow downloads them using `vercel pull`;
   application credentials do not need to be duplicated in GitHub secrets.
6. If the Vercel Git integration already deploys this repository, disable its
   automatic deployments for `main` so each push creates only one deployment.
   Merge this into an existing `vercel.json`, or create the file:

   ```json
   {
     "$schema": "https://openapi.vercel.sh/vercel.json",
     "git": {
       "deploymentEnabled": {
         "main": false
       }
     }
   }
   ```

   Apply this when the Actions secrets are ready. It leaves other branches'
   Git deployment behavior unchanged.
7. Commit and push the workflow to `main`. Open
   [GitHub Actions](https://github.com/sn1perdj/consultation_ss/actions), select
   **Deploy production to Vercel**, and confirm the run succeeds. The deploy
   step prints the deployment URL; verify the production domain shows the change.

Deployment is not active until the secrets are configured and the workflow is
pushed to GitHub. Missing secrets cause an explicit error before building.

Reference: [Vercel external CI/CD documentation](https://vercel.com/docs/git/external-pipelines).

# Publishing

Commands used to publish this repository and the built desk. No database is
involved: the desk is a static single page and every value it needs is bundled
at build time.

## 1. Push to GitHub

```text
git init
git add .
git commit -m "MeritSplit Desk: contract, desk, docs and tests"
git branch -M main
git remote add origin https://github.com/<your-account>/meritsplit-desk-genlayer.git
git push -u origin main
```

Subsequent updates:

```text
git add .
git commit -m "Update deployment record"
git push
```

## 2. Build on Vercel

### From the dashboard

1. **Add New Project** → import the repository.
2. Framework preset: **Vite**.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Install command: `npm install`
6. Environment variables: **none required**. Do not add any database URL —
   there is no data store. Optionally set `VITE_CONTRACT_ADDRESS` if a preview
   should point at a different deployment; otherwise the address in
   `deployments/active.json` is used.
7. Deploy.

### From the CLI

```text
npm install -g vercel
vercel link
vercel --prod
```

When prompted: framework **Vite**, build command `npm run build`, output
directory `dist`. Skip the prompt for any database or storage integration.

## 3. After a redeploy of the contract

```text
node scripts/set-address.mjs 0xYourNewAddress --commit <source-commit>
node scripts/prepare-site.mjs
node scripts/verify-live.mjs --write
git add deployments && git commit -m "Record new deployment" && git push
```

Vercel rebuilds from the pushed commit, so the address reaches the published
page without any further configuration.

## 4. Checks before publishing

```text
python -m pytest tests -q
node --test tests/adapter.test.mjs
node scripts/prepare-site.mjs
npm run build
```

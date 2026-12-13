# Contributing to Qore-OSS

Thank you for helping improve Qore-OSS!

## Ground Rules

- **Never commit secrets**: Do not commit `.env*` files (other than `.env.example`), API keys, service-role tokens, database connection strings, `supabase/.temp/`, or real customer data.
- **Keep third-party assets clean**: Do not introduce external hotlinked images, scraped datasets, or third-party media without verified open-source compatible redistribution rights documented in `THIRD_PARTY_NOTICES.md`.
- **Preserve security controls**: Do not weaken RLS policies, database column grants, CORS allowlists, webhook signature verification, or tracking consent gates.

## Local Development Workflow

1. Fork and create a feature branch from `main`.
2. Copy `.env.example` to `.env.local` and point only to your own isolated development Supabase project.
3. Make focused changes with tests covering new or modified logic.
4. Run all checks before opening a pull request:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
5. Run secret scanning (e.g., Gitleaks / TruffleHog) locally if available to verify zero credentials were staged.

## Pull Request Guidelines

- Describe what changed, why, and how you tested it.
- Keep diffs scoped to the task; avoid unrelated formatting churn.
- Flag any changes to database migrations (`supabase/migrations/`), Edge Functions, or environment variables explicitly in your PR description.

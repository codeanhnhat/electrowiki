# Security policy

Do not report security vulnerabilities in public issues. Contact the site owner through a private channel once one is configured.

Before production, configure admin MFA, provider rate limits, Cloudflare WAF, backups, monitoring and file scanning. Never commit `.env.local`, Supabase service-role credentials or private keys.

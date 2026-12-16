@AGENTS.md

# Session handoff — read first

At the start of a session, read `docs/SESSION_NOTES.md`. It covers how the owner works (branch,
then merge only on "Merge"), recent changes, branches not to merge, and open items. Update it at the
end of a long session.

# Deployment — do NOT use the Vercel MCP tools

This project deploys automatically through Vercel's Git integration: pushing to
`main` triggers a production build, and pushing any branch triggers a preview
build. You do NOT need the Vercel MCP tools (`deploy_to_vercel`,
`list_deployments`, `get_deployment`, `list_projects`, `list_teams`, etc.) to
deploy — they only read status, and calling them forces the user to approve a
permission popup every session (the MCP server ID rotates, so saved allow-rules
never match). To deploy: commit, push to the target branch, and tell the user it
will deploy via Git integration. Only call a Vercel MCP tool if the user
explicitly asks you to check/verify deployment status.

# Support guide — keep it current

The support agent answers customer email from `docs/support/SUPPORT_GUIDE.md` and the code on
`main`. Any change customers can see (screens, button names, steps, error messages, limits, prices,
dates, emails, who can do what) updates the guide in the same branch. If it changes a screen shown in
the guide's "Help screenshots" table, re-run `scripts/help-shots.mjs` or mark that row *(out of date)*.
Support API changes (`app/api/admin/support/**`, `app/lib/support-*.ts`) also update `docs/support/AGENT.md`.
For a new feature or changed flow, the guide says who can use it, where it is (real button names), and
gets one or two "**Q:** … **A:** …" pairs in customers' words. If the change makes an entry in
`docs/support/LESSONS.md` wrong, fix it or mark it *(retired: why)*. Never put customer details in
`docs/support/` (the repo is public).
New or changed league settings, money rules or commissioner tools also go into the support lookup's
league report (`supportLeagueReport` in `app/lib/pool-store-postgres.ts`: show the setting, and add a
`checks` line when it's missing or misconfigured) and into the guide's "How it works and why" section
(the rule, why, a worked example, and the code location), so the agent sees what the admin view shows.

# Founder league look — switched off (remember this)

Since Dec 2026 the founder league ("Golf Majors Pool", id `golf-majors-pool`) uses the same look as
every other league; only its money rules differ (free for life, no season pass, nothing paid back from
its pots). The app admin's "See it as other leagues do" switch was removed with it. If the user asks to
bring back the founder league's own look (or that switch), follow `docs/FOUNDER_LOOK.md`: set
`FOUNDER_LOOK = true` in `app/pool-data.tsx`, which restores every founder visual and the switch.

# One commissioner per league

Co-commissioners were removed in Dec 2026 (each league has exactly one commissioner, who handles the
money). The old `league_members.co_commissioner` column stays but is always false.

# Team skills

Project skills (written for this repo): `keyword-research`, `local-seo-page`, `hvac-blog-post`, `lead-gen-landing`, `web-design-qa`, `ai-search-visibility`, `rank-tracking`, `review-engine`, `competitor-gap`.

## Design skills added 2026-11-25 (owner request)
Third-party, open source, used by Chloe Vance (UI/UX & CRO) and Sophia Reynolds. Project rules in `CLAUDE.md` and `marketing/unslop-style.md` always take precedence.

| Skill folder | Source | License | Installed | Left out on purpose |
|---|---|---|---|---|
| `impeccable/` | github.com/pbakaus/impeccable @ b49177d | Apache-2.0 (`LICENSE`, `NOTICE.md`) | `SKILL.md`, `reference/` | `scripts/` (downloads and runs a binary), hooks, live mode |
| `ui-ux-pro-max/` | github.com/nextlevelbuilder/ui-ux-pro-max-skill @ 8db3633 | MIT | everything (instructions, CSV data, local Python search scripts) | none |
| `design-taste-frontend/` (Taste skill) | github.com/Leonxlnx/taste-skill @ d1a2bb4 | MIT | `SKILL.md`, `references/`, `library/` | `scripts/`, 38 MB `assets/`, the Stop hook in its frontmatter |
| `emil-design-eng/`, `improve-animations/`, `review-animations/`, `animation-performance/`, `animation-vocabulary/`, `find-animation-opportunities/`, `choreograph/`, `break-ui/` | github.com/emilkowalski/skill @ 64eb3de | MIT | the web skills | Swift, Expo and native-mobile skills (not used on this site) |

Each third-party `SKILL.md` has a short project note under its frontmatter. To update: re-copy from the source repo, keep the exclusions and the note.

## SEO skills added 2026-11-25 (owner request)
| Skill folder | Source | License | Installed | Left out on purpose |
|---|---|---|---|---|
| `seo/` (router for `/seo audit`, `/seo local`, `/seo backlinks`, `/seo geo`), `seo-audit/`, `seo-local/`, `seo-geo/`, `seo-backlinks/`, `seo-schema/`, `seo-technical/`, `seo-page/`, `seo-content/` | github.com/AgriciDaniel/claude-seo @ 468ed5b | MIT (`LICENSE.txt` in each folder) | `SKILL.md` + references | The plugin launcher and ~60 Python scripts, the PostToolUse schema hook, subagents, extensions and paid-API integrations (DataForSEO, Moz, Ahrefs, Firecrawl). The project's own Search Console/GA4 pipeline, build, site-metrics, Lighthouse and Playwright cover those checks. |

**Not installed: github.com/younesbenallal/seo-skills.** The repository has no license, and this repository is public, so copying its files here would redistribute them without permission. Its `backlink-outreach` skill also covers niche edits and link exchanges, which conflict with the no-paid-links rule. The owner can install it on their own computer for personal use (`npx skills add …`). The team covers the same jobs with `marketing/backlinks/30-day-presence-plan.md`, the daily Search Console playbook, `hvac-blog-post` and `local-seo-page`.

## Marketing and design skills added 2026-12-31 (owner request, from a reel shared 2026-12-30)
| Skill folder | Source | License | Installed | Left out on purpose |
|---|---|---|---|---|
| `mk-seo-audit/`, `mk-ai-seo/`, `mk-cro/`, `mk-copy-editing/`, `mk-analytics/` | github.com/coreyhaines31/marketingskills @ 47035bb | MIT (`mk-seo-audit/LICENSE-marketingskills`) | `SKILL.md`, `references/`, two read-only Node scripts (`mk-ai-seo/scripts/check-ai-crawlers.mjs` fetches robots.txt and probes pages; `mk-cro/scripts/screen-counts.mjs` counts screen elements). Code reviewed: no dependencies, no file writes, no installs. | `evals/`. The other ~55 skills in the repo (ads, cold email, paywalls and the like) don't fit this business. Folders are prefixed `mk-` because `seo-audit/` already exists. |
| `frontend-design/`, `theme-factory/` | github.com/anthropics/skills @ 719bc4d | See each folder's license | `SKILL.md` + themes | `theme-showcase.pdf`. Theme Factory themes slides and documents, not the website: don't use it to restyle the site (the brand colors stay). |

Project rules still win: no skill changes the facts, the service area or the services (owner 2026-12-30).

## Google Cloud skills added 2027-01-01 (owner request, from a reel shared 2026-12-31)
| Skill folder | Source | License | Installed | Left out on purpose |
|---|---|---|---|---|
| `firebase-basics/`, `cloud-run-basics/`, `gemini-api/` | github.com/google/skills @ 6b178b3 (`skills/cloud/`) | Apache-2.0 (`gemini-api/LICENSE-google-skills`) | `SKILL.md` + `references/` (instructions only: no scripts, hooks or binaries) | The rest of the library. Copied from the official repository rather than through `npx skills add`, because that command downloads and runs a third-party npm CLI; the files are identical. |

Rule (owner 2027-01-01): no Google Cloud project, billing, data migration or deploy without the owner's explicit OK. Assessment: `apps/crm/GOOGLE-CLOUD-ASSESSMENT.md`.

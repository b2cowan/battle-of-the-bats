# PM brief: Next.js security upgrade

> Written 2026-12-02. Plan: `NEXTJS_UPGRADE_PLAN.md`. Status: the board (`nextjs-upgrade`).

## What it protects

The framework the whole product runs on has published security holes in the version we run. The serious ones would
let an attacker who sends a crafted request run their own code on our servers. Some of the doors those holes sit
behind answer to anyone on the internet, without signing in: the image-resizing address the framework opens by default,
and the preview pictures shown when a tournament or club link is shared. Running someone else's code on our servers
would put every club's information at risk.

Our dependency check finds **5 critical and 22 high** findings. This upgrade, plus routine refreshes of seven smaller
libraries, takes both numbers to **zero** without accepting a single finding.

## What changes for customers

**Nothing they can see.** No screen, wording or flow changes. Things that could go visibly wrong, each with a specific
check before release:
- the preview picture when a link is shared (could shift by a few pixels);
- a coach's team page opened from a bookmark (the framework now matches page addresses more strictly);
- Excel and calendar downloads (now compressed on the way out);
- uploading an iPhone photo and the home-screen app icon (these depend on an image library that only a real deployed
  build proves).

## Priority

**High, ahead of feature work.** It is a security fix for holes that are public knowledge. It also blocks every
future release: the release gate's security step stays red until it lands, by the owner's 2026-12-01 ruling to accept
nothing.

## The decisions it needs (detail in the plan §7)

1. **Version 16.4.6**, the latest stable release. A smaller step to 16.3.8 would leave two critical holes open.
2. **Release route:** ship the upgrade **on its own** to production as soon as staging proves it (recommended; needs
   one recorded waiver because the release gate expects staging to have built that exact package), or ship it inside
   the next full release (no waiver, but it waits for club News, paid events and the tournament fixes to be ready).
3. Permission to pin a small library's version if a routine refresh cannot reach its fixed release, rather than accept
   the finding.
4. Leave on the framework's new "you have a security hole, upgrade" reminder for AI sessions.
5. Skip the multi-day soak used on the last upgrade.
6. Walk the iPhone-photo check on staging (already owed from the 1 December release).

## Success criteria

- The dependency check reads **0 critical, 0 high**, with nothing on the accepted list.
- Staging and production builds succeed. App icons, shared-link pictures, exports, sign-in and iPhone photo uploads
  work on the **deployed** site.
- The whole-product layout check on staging shows no new findings.
- The release gate passes its security step for the first time.
- Rollback stays one click away (redeploy the 1 December production build), and is used only for an outage, because it
  would re-open the holes.

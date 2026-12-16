# Review playbook: CHICAGO AIRCARE PRO
Owners: **Hannah Carter** (profiles), **Rachel Morgan** (requests and tracking) · Approved by **Sophia Reynolds**

## Our review links (owner, 2026-11-19)
- **Google, direct:** https://g.page/r/CclD2bGyjAf7EBE/review (opens the write-a-review box)
- **Short link for texts, emails, invoices:** https://aircareprohvac.com/review/ (works once this PR is live; same button for every customer)
- **QR code** (points to the short link): `marketing/reviews/review-qr.png` (print) · `review-qr.svg` (vector)

**Rules:** only real customers, after real jobs. Never pay, discount, or offer gifts for reviews. Never ask only happy customers ("review gating"). Never write reviews for customers or post them from company devices. **Yelp forbids asking for reviews**: never ask for Yelp reviews; just let Yelp exist.

## The routine after every job (2 minutes)
1. **At the end of the job, in person:** "An honest Google review really helps a small Chicago company like ours. I'll text you the link." (Ask every customer, not only the happy ones.)
2. **Within 2 hours, by text** (automatic in Housecall Pro → Settings → Review requests, or send manually).
3. **3 days later:** one reminder if there's no review. Never more than one. The CRM lists it in Follow-ups as "Review reminder" (owner 2026-12-16). **No gift, discount or 10% off for a review:** Google's policy forbids any incentive for a review and removes incentivized reviews; the profile can lose features. A discount can be offered for something else (a referral, joining Comfort Club), never tied to a review.
4. **Reply to every new review the same day, within a few hours** (owner rule 2026-12-15). A scheduled check every 3 hours (8 AM to 8 PM Chicago) reads new Google reviews, Hannah drafts the reply per the rules below, and it posts through the GBP API. 1–2 star reviews are drafted and sent to the owner first, never posted without his OK.

## Text message (SMS)
> Hi {first name}, this is {tech name} from Chicago Aircare Pro. Thanks for having us today! Would you share how the {service} went in a quick Google review? It takes 30 seconds: https://g.page/r/CclD2bGyjAf7EBE/review Thank you!

## Reminder (day 3, once)
> Hi {first name}, quick reminder from Chicago Aircare Pro. If you have 30 seconds, your Google review helps neighbors find an honest HVAC company: https://g.page/r/CclD2bGyjAf7EBE/review Thanks again!

## Email
**Subject:** How did we do, {first name}?
> Thanks for choosing Chicago Aircare Pro for your {service}. An honest Google review, good or bad, helps other Chicago homeowners find us: https://g.page/r/CclD2bGyjAf7EBE/review
> Questions about your service? Reply to this email or call (773) 644-8227.

## What helps reviews rank (ask naturally, never script the customer)
Customers who mention the **service** and the **neighborhood** ("fixed our boiler in Rogers Park") help local rankings. It's fine to say: "If you mention what we fixed, that helps other people with the same problem."

## Replying to reviews (owner 2026-11-28: the team replies to every review and rewrites the old replies)
**Who:** Hannah Carter drafts, Sophia approves. Until the GBP API is approved the owner pastes them; after approval the team posts them through the API.

**What makes a reply good for local SEO without looking spammy:**
- Name the **service** and the **town or neighborhood** once, the way a person would say it: "glad we got your boiler running again in Rogers Park". Only if the review itself mentions them, or the owner confirms the job. Never invent the job.
- 2–4 sentences, written to the customer, not to Google. No keyword lists, no links, no "best HVAC company in Chicago".
- Thank them by first name as shown on the review. Never add details the customer didn't share (address, price, what was in the house).
- Sign as "The Chicago Aircare Pro team". **Never the founder's name.**
- Negative reviews: apologize, no arguing, no private details, invite them to call. One reply only.
- Rewriting old replies: same rules. Keep anything the owner promised in the original reply.

**Templates (adapt every time, never paste the same reply twice):**
- **5★:** "Thank you, {name}! Glad we could get your {furnace/boiler/AC} working again in {area}. We're here 24/7 if you ever need us. – The Chicago Aircare Pro team"
- **4★:** "Thanks for the review, {name}! If there's anything we could have done better on your {service}, call us at (773) 644-8227. We'd like to hear it. – The Chicago Aircare Pro team"
- **1–3★:** "We're sorry, {name}. That's not the experience we want for anyone. Please call us directly at (773) 644-8227 so we can make it right. – The Chicago Aircare Pro team"

### Old replies to rewrite
Owner: send screenshots of the Google reviews **with your current replies**. Hannah logs each one in `marketing/reviews/reply-rewrites.md` (review date, rating, first name, old reply, new reply) for approval before posting.

## Old templates (kept for reference)
- **5★:** "Thank you, {name}! Glad we could get your {furnace/boiler/AC} running again in {area}. We're here 24/7 if you ever need us. – The Chicago Aircare Pro team"
- **4★:** "Thanks for the review, {name}! If there's anything we could have done better, call us at (773) 644-8227. We'd love to hear it."
- **1–3★:** "We're sorry, {name}. That's not the experience we want for anyone. Please call us directly at (773) 644-8227 so we can make it right." (No arguing, no customer details in public.)

## Leave-behind card (print)
"Thanks for choosing Chicago Aircare Pro! Scan to leave a Google review." + QR code (`review-qr.png` → https://aircareprohvac.com/review/) + phone (773) 644-8227.

## Needed from the owner
- ~~Google review link~~ ✅ received 2026-11-19, added to the site, QR and templates.
- **Public Google profile URL** (Maps "Share" link) for `sameAs`, once the name shows CHICAGO AIRCARE PRO.
- Turn on **review requests in Housecall Pro**, after its public name shows CHICAGO AIRCARE PRO.

## Tracking (Rachel Morgan)
Weekly in the daily report: new Google reviews, average rating, and replies sent. Goal: TODO(owner). Steady beats bursts, e.g. 2–4 new real reviews per week.

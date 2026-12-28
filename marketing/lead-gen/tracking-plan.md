# Conversion tracking plan

All events go to `window.dataLayer` via `src/lib/tracking.ts`. GTM (`PUBLIC_GTM_ID`, live container `GTM-K3PBQCR9`) forwards them to GA4, Google Ads, Meta, etc.

| Event | Fired when | Params | GA4 key event | Google Ads conversion (value) |
|---|---|---|---|---|
| `lead_emergency` | Emergency form submitted OK | funnel, placement, value, currency | ✔ | Emergency lead ($300 TODO) |
| `lead_quote` | Quote form submitted OK | funnel, placement, value, currency | ✔ | Estimate request ($500 TODO) |
| `lead_maintenance` | Maintenance form submitted OK | funnel, placement, value, currency | ✔ | Tune-up signup ($150 TODO) |
| `lead_quick` | Fast 4-field quote submitted OK | funnel, placement, value, currency | ✔ | Fast quote ($200 TODO) |
| `click_to_call` | Any `tel:` link with `data-track` clicked | placement | ✔ | Website call click (secondary) |
| `click_to_sms` | Any `sms:` link with `data-track` clicked | placement | ✔ | (secondary) |
| `click_book_online` | Housecall Pro "Book online" link clicked | placement | ✔ | Booking click (secondary); primary = HCP booking webhook |
| `click_form_link` | Mobile-bar Quote/Dispatch or banner "Request dispatch" clicked | placement | ✗ | — |
| `click_review_link` | "Leave a Google review" clicked (reviews block, /review/ page) | placement | ✗ | — |
| `form_start` | First focus inside a lead form | funnel, placement | ✗ | — |
| `form_error` | Validation fails or endpoint errors | funnel, placement, reason | ✗ | — |

Every event also carries `page_path`. All `lead_*` events also carry `lead_score` and `lead_tier` (`hot` ≥ 7, `warm` 4–6, `nurture` ≤ 3) from `src/lib/leadScore.ts`. Use `lead_tier = hot` as a GTM condition for a high-value Ads conversion, and route hot leads to an immediate callback.
Placements include `mobile_bar`, `emergency_banner`, `emergency_banner_mobile`, `header`, `pre_footer`, `<page>_hero`, `area_<slug>`.

## GTM setup checklist
- [ ] Custom Event triggers for each event name above
- [ ] Data Layer Variables: `funnel`, `placement`, `value`, `currency`
- [ ] GA4 Event tags, and mark `lead_*` and `click_to_call` as key events
- [ ] Google Ads Conversion tags using `value` / `currency`; enable Enhanced Conversions for leads
- [ ] Google Ads call conversions (calls from ads plus website call tracking via Google forwarding number)
- [ ] Call tracking (CallRail etc.): dynamic number insertion via JS only; canonical number stays in HTML and schema
- [ ] Housecall Pro: send completed online bookings back as a conversion (HCP webhook → Zapier → GA4 Measurement Protocol / Ads offline import), or set up cross-domain tracking if HCP supports a GTM container
- [ ] Offline conversion import from CRM using `gclid` (closes the loop on booked/sold jobs)
- [ ] Consent mode v2 configured if required for your audience

## QA
1. `npm run build && npm run preview`
2. GTM Preview → submit each funnel → confirm event, params and the tag fired.
3. Confirm the CRM/webhook received the payload, including attribution fields.

## GA4 status (Rachel Morgan, 2026-11-19)
- **Installed:** GA4 property `G-J25SG73ES5` runs through GTM `GTM-K3PBQCR9` (read from the public container). Enhanced measurement is on: page views, scrolls, outbound clicks (includes Housecall Pro booking clicks), form and file events.
- **Done 2026-12-26 (owner, GTM version 3 "lead click event"):** GA4 Event tag "GA4-lead clicks" on trigger "ACP clicks" with the `placement` variable. Verified on the live site: tapping Call sends `click_to_call` with `placement` to GA4. Left: mark `click_to_call`, `click_to_sms`, `click_book_online` as Key events in GA4 once they appear.
- **Before that, not in GA4:** our own dataLayer events (`click_to_call`, `click_to_sms`, `click_book_online`, `click_review_link`, `click_form_link`). The container has no GA4 Event tag for them, so **phone and text taps are not counted as conversions yet**.

### Owner step in Google Tag Manager (about 5 minutes)
1. tagmanager.google.com → container GTM-K3PBQCR9 → **Variables** → User-Defined → New → *Data Layer Variable*, name `placement`, variable name `placement`. Save.
2. **Triggers** → New → *Custom Event*, event name `click_to_call|click_to_sms|click_book_online|click_review_link|click_form_link`, tick **Use regex matching**. Name it "ACP clicks". Save.
3. **Tags** → New → *Google Analytics: GA4 Event*, Measurement ID `G-J25SG73ES5`, Event name `{{Event}}`, Event parameter `placement` = `{{placement}}`. Trigger: "ACP clicks". Save.
4. **Preview** on aircareprohvac.com, tap Call / Text / Book, confirm the tag fires → **Submit / Publish**.
5. GA4 → Admin → **Events** (after the events show up, usually within 24 h) → mark `click_to_call`, `click_to_sms` and `click_book_online` as **Key events**.

## Google Ads tag (owner 2026-12-02)
- Tag `AW-17854617709` loads with GTM on production (first interaction), from `src/layouts/BaseLayout.astro`.
- Conversion `AW-17854617709/i8luCNykmeUcEO2w38FC` (named "Contact form submission" in Google Ads) fires from `src/lib/tracking.ts` on `click_book_online`, `click_to_call` and `click_to_sms`, because leads go to Housecall Pro, phone and text (forms are off). Verified locally: gtag config, viewthrough and conversion requests to googleadservices.com.
- Suggestion for Grace Whitman: in Google Ads, rename that action to "Lead: call/text/booking click", or create separate actions per type.

- **Holiday offer strip (2026-12-27 → 2027-01-05):** placement `holiday_promo` on `click_book_online` and `click_to_call` (site-wide strip, `src/components/HolidayPromo.astro`). Compare its clicks with `emergency_banner` to see whether the offer pulls calls.

- 2026-12-28: `click_review_link` placements added: `area_<slug>_rating`, `area_<slug>_reviews` (area pages), `<placement>_rating` and `<placement>_google` (ReviewsBlock), `home_hero` now shows the Google rating.

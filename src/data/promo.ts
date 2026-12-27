/**
 * Holiday theme + offer (owner 2026-12-27): "10% off any repair" (then "repair and installation", same day) for 10 days from today, holiday look for the same
 * 10 days, then the normal site returns by itself. Dates are Chicago days: Sun Dec 27, 2026 through Tue Jan 5, 2027.
 * Built pages include it only while the window is open, and a tiny inline script hides it in the browser once the
 * window ends (so a page built before Jan 6 never shows an expired offer). Owners: Rachel Morgan (offer/CTAs),
 * Chloe Vance (theme). No other terms were given by the owner: don't add any.
 */
export const holidayPromo = {
  startUtc: '2026-12-27T06:00:00Z', // Dec 27, 00:00 Chicago
  endUtc: '2027-01-06T06:00:00Z', // Jan 6, 00:00 Chicago (offer runs through Jan 5)
  offer: '10% off repairs and installations',
  offerShort: '10% off repairs & installs',
  until: 'January 5',
  untilShort: 'Jan 5',
};
export const isHolidayPromo = (d = new Date()) => d >= new Date(holidayPromo.startUtc) && d < new Date(holidayPromo.endUtc);

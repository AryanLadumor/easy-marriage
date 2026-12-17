// Illustrative planning data until each module is connected.
export const sample = {
  guests: 268,
  vendors: 8,
  rsvp: { attending: 120, pending: 54, declined: 12 },
  expenses: [
    ["Venue & catering", 620000],
    ["Photography & film", 275000],
    ["Decor & florals", 210000],
    ["Music & entertainment", 140000],
  ],
} as const;

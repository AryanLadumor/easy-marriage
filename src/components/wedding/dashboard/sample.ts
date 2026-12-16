// Illustrative planning data until each module is connected.
export const sample = {
  completed: 32,
  taskCount: 48,
  guests: 268,
  vendors: 8,
  rsvp: { attending: 120, pending: 54, declined: 12 },
  tasks: [
    ["Confirm wedding photographer", "Today", "Aarav"],
    ["Finalize Mehendi artist", "Tomorrow", "Meera"],
    ["Complete guest list", "6 Jan", "Aarav"],
    ["Confirm floral decorations", "8 Jan", "Meera"],
  ],
  expenses: [
    ["Venue & catering", 620000],
    ["Photography & film", 275000],
    ["Decor & florals", 210000],
    ["Music & entertainment", 140000],
  ],
} as const;

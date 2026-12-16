// Illustrative planning data until each module is connected.
export const sample = {
  eventCount: 6,
  completed: 32,
  taskCount: 48,
  guests: 268,
  vendors: 8,
  rsvp: { attending: 120, pending: 54, declined: 12 },
  events: [
    ["12", "Feb", "Mehendi Ceremony", "4:00 PM", "The Garden Pavilion"],
    ["13", "Feb", "Haldi Ceremony", "10:00 AM", "Lakeview Courtyard"],
    ["13", "Feb", "Sangeet Night", "7:00 PM", "The Royal Ballroom"],
    ["14", "Feb", "Wedding Ceremony", "9:00 AM", "The Heritage Palace"],
  ],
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

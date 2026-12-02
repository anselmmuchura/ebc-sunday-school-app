// Everything about the schedule's shape lives here: roles, seats and rules.
// rule: 'any' | 'female' (women only) | 'mixed' (Two Adult Rule: needs a female and a male, no shared surname)

export const YEARS = [2026, 2027, 2028];
export const DEFAULT_YEAR = 2027;

export const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export const MS3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const BANDS = {
  am: 'Welcome',
  h9: 'First hour · 9 – 10 AM',
  pr: '',
  h10: 'Second hour · 10 AM – 12 noon',
  pm: '',
};
export const BAND_ORDER = ['am', 'h9', 'pr', 'h10', 'pm'];

export const ROLES = [
  { id: 'reg', name: 'Registration Desk', when: 'Check-in and sign-out', band: 'am', rule: 'any', seats: ['Volunteer'] },
  { id: 'hall', name: 'Hall Monitor', when: 'Watches the children outside during bathroom break', band: 'am', rule: 'any', seats: ['Monitor'] },
  { id: 'n1', name: 'Nursery', when: '9 – 10 AM', band: 'h9', rule: 'female', seats: ['Childcare'] },
  { id: 'c36', name: '3 – 6 Yrs', when: '9 – 10 AM', band: 'h9', rule: 'mixed', seats: ['Teacher', 'Assistant'] },
  { id: 'c711', name: '7 – 11 Yrs', when: '9 – 10 AM', band: 'h9', rule: 'mixed', seats: ['Teacher', 'Assistant'] },
  { id: 'praise', name: 'Praise Time', when: '', band: 'pr', rule: 'any', seats: ['Leader'] },
  { id: 'n2', name: 'Nursery', when: '10 AM – 12', band: 'h10', rule: 'female', seats: ['Teacher', 'Assistant', 'Assistant'] },
  { id: 'c34', name: '3 – 4 Yrs', when: '10 AM – 12', band: 'h10', rule: 'mixed', seats: ['Teacher', 'Assistant', 'Assistant'] },
  { id: 'c56', name: '5 – 6 Yrs', when: '10 AM – 12', band: 'h10', rule: 'mixed', seats: ['Teacher', 'Assistant', 'Assistant'] },
  { id: 'c78', name: '7 – 8 Yrs', when: '10 AM – 12', band: 'h10', rule: 'mixed', seats: ['Teacher', 'Assistant', 'Assistant'] },
  { id: 'c911', name: '9 – 11 Yrs', when: '10 AM – 12', band: 'h10', rule: 'mixed', seats: ['Teacher', 'Assistant', 'Assistant'] },
  { id: 'pm', name: 'Afternoon Service Minder', when: '', band: 'pm', rule: 'any', seats: ['Minder'] },
];

export const RULE_TEXT = { female: 'Women only', mixed: 'Needs a male and a female' };

export const TOTAL = ROLES.reduce((n, r) => n + r.seats.length, 0);

export function roleById(id) {
  return ROLES.find((r) => r.id === id) || null;
}

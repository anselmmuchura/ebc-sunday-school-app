// Pure helpers shared by the browser (friendly errors) and the server (the real enforcement).
import { MN, roleById } from './config';

export const pad = (n) => String(n).padStart(2, '0');

export function nkey(name) {
  return String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Married = same surname (the church's working rule). Last word of the name.
export function surname(name) {
  const parts = nkey(name).split(' ');
  return parts[parts.length - 1].replace(/[^\p{L}'-]/gu, '');
}

export function sundays(year, month) {
  const out = [];
  const d = new Date(Date.UTC(year, month, 1));
  while (d.getUTCMonth() === month) {
    if (d.getUTCDay() === 0) out.push(d.getUTCDate());
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

// A month is closed to volunteers once it has ended.
export function isPast(year, month, now = new Date()) {
  return new Date(Date.UTC(year, month + 1, 1)) <= now;
}

export function validatePerson(rawName, rawGender) {
  const name = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (name.length > 80) return { error: 'That name is too long.' };
  if (name.split(' ').length < 2) return { error: 'Enter your first and last name.' };
  if (!/^[\p{L}\p{M}'’.\- ]+$/u.test(name)) return { error: 'Use letters only in your name.' };
  if (rawGender !== 'F' && rawGender !== 'M') return { error: 'Choose Female or Male.' };
  return { name, gender: rawGender };
}

/**
 * Can `person` take seat `seat` of `role` in a month whose current signups are `monthSignups`?
 * monthSignups: [{ role, seat, name, gender }]. Returns null when allowed, else { code, text }.
 */
export function checkSeat({ role, seat, person, monthSignups, month }) {
  const key = nkey(person.name);
  const mine = monthSignups.find((s) => nkey(s.name) === key);
  if (mine) {
    const r = roleById(mine.role);
    return {
      code: 'already',
      text: `You already serve${month != null ? ' in ' + MN[month] : ' this month'} as ${r ? r.name : 'another role'} (${r ? r.seats[mine.seat] : ''}). Release that role first to take a different one.`,
    };
  }
  if (role.rule === 'female' && person.gender !== 'F') {
    return { code: 'rule', text: 'The nursery is for women only.' };
  }
  if (role.rule === 'mixed') {
    const others = monthSignups.filter((s) => s.role === role.id && s.seat !== seat);
    const sn = surname(person.name);
    if (others.some((o) => surname(o.name) === sn)) {
      return {
        code: 'rule',
        text: 'Someone on this team shares your surname. Two adults who are married to each other do not satisfy the Two Adult Rule.',
      };
    }
    const after = [...others, { gender: person.gender }];
    const hasF = after.some((o) => o.gender === 'F');
    const hasM = after.some((o) => o.gender === 'M');
    const need = (hasF ? 0 : 1) + (hasM ? 0 : 1);
    const left = role.seats.length - after.length;
    if (need > left) {
      return {
        code: 'rule',
        text: 'This team needs a male and a female. ' + (hasM ? 'This seat has to go to a female.' : 'This seat has to go to a male.'),
      };
    }
  }
  return null;
}

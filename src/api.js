import { createClient } from '@supabase/supabase-js';
import { demo } from './demo.js';

// Opened from another device during development, 127.0.0.1 would mean that device, so go through the dev server
const away = import.meta.env.DEV && !['localhost', '127.0.0.1'].includes(location.hostname);
export const db = SHOWCASE ? demo : createClient(away ? `${location.origin}/db` : import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY);

// Resolves to data, or throws an Error whose message is fit to show a person.
export async function ask(query) {
  const { data, error } = await query;
  if (!error) return data;
  const m = error.message || '';
  if (/fetch|network/i.test(m)) throw new Error("We can't reach the club right now. Check your connection and try again.");
  if (/profiles_phone/.test(m)) throw new Error('Enter a phone number using digits, spaces and + only.');
  if (/violates check/.test(m)) throw new Error('One of those details is missing or too long. Check the form and try again.');
  throw new Error(m);
}

export const money = (cents) => `$${(cents / 100).toFixed(2)}`;
export const when = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// Tiny element builder. Text always goes in as text, so nothing a person types can become HTML.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((k) => k != null && k !== false));
  return el;
}

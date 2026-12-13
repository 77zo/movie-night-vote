export function initials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).trim().slice(0, 2).toUpperCase();
}

export function count(n, lang, kind = 'votes') {
  const digits = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : lang).format(n);
  if (lang === 'en') return digits + ' ' + (n === 1 ? kind.slice(0, -1) : kind);
  const form = new Intl.PluralRules('ar').select(n);
  const forms =
    kind === 'members'
      ? { one: 'عضو', two: 'عضوان', few: 'أعضاء', many: 'عضوًا' }
      : { one: 'صوت', two: 'صوتان', few: 'أصوات', many: 'صوتًا' };
  return digits + ' ' + (forms[form] || forms.one);
}

import { BUILDING, formKey, INDUSTRIES, LIBRARY, suggestedForms } from '../index';

const all = INDUSTRIES.flatMap((i) => i.forms);
const ready = (id: string) => LIBRARY.some((t) => t.id === id);

describe('the forms catalog', () => {
  it('names each form once, with a public link (or a built-in template) and a state', () => {
    const keys = all.map(formKey);
    expect(new Set(keys).size).toBe(keys.length);
    for (const f of all) {
      // A store-bought book has no blank to download; it needs a link only when it has to be built.
      if (f.source || !f.templateId) expect([f.name, f.source?.startsWith('https://')]).toEqual([f.name, true]);
      expect([f.name, /^([A-Z]{2})$/.test(f.region ?? '')]).toEqual([f.name, true]);
    }
  });

  it('points only at built-in templates that exist, and lists every built-in', () => {
    const known = new Set([...LIBRARY, ...BUILDING].map((t) => t.id));
    for (const f of all) if (f.templateId) expect(known.has(f.templateId)).toBe(true);
    const listed = new Set(all.map((f) => f.templateId));
    for (const t of LIBRARY) expect([t.id, listed.has(t.id)]).toEqual([t.id, true]);
  });

  it('suggests ready templates first, then forms from the user’s state', () => {
    const forms = suggestedForms({ industries: ['construction-testing'], goal: null, state: 'WA' }, ready).map((x) => x.form);
    const firstBuild = forms.findIndex((f) => !(f.templateId && ready(f.templateId)));
    expect(forms.slice(0, firstBuild).every((f) => f.templateId && ready(f.templateId))).toBe(true);
    expect(forms[firstBuild].region).toBe('WA');
  });
});

import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { claimGames, type MyTeam } from '@inkstat/basketball';
import { formKey, GOALS, INDUSTRIES, LIBRARY, suggestedForms, type Goal, type KnownForm, type WorkProfile } from '@inkstat/forms';

import { currentTeam, listGames, saveGame, saveTeam, setCurrentTeam } from '@/db/basketball';
import { newId } from '@/lib/files';
import { EMPTY_PROFILE, loadProfile, saveProfile, stateName, STATES } from '@/lib/profile';
import { Badge, Button, Card, T } from '@/ui/components';
import { base, fonts, radius, space, useColors } from '@/ui/theme';

const ready = (id: string) => LIBRARY.some((t) => t.id === id);

/** Scorekeeping isn't paperwork: it gets its own questions (your team, your scorebook) instead of goal and state. */
const SCOREKEEPING = 'scorekeeping';
const SCOREBOOKS: KnownForm[] = INDUSTRIES.find((i) => i.id === SCOREKEEPING)?.forms ?? [];

type Step = 'work' | 'goal' | 'forms' | 'team' | 'scorebook';

/**
 * Onboarding, skippable questions: the user's work; for paperwork, what they want
 * InkStat for and which of those forms they use (from their state, if it has its
 * own); for scorekeeping, which team they keep the book for and which scorebook.
 * The answers stay on this phone and only decide what is pinned first; nothing
 * is hidden. Shown once on first launch, and again from More.
 */
export default function Welcome() {
  const db = useSQLiteContext();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<WorkProfile>(EMPTY_PROFILE);
  const [pickingState, setPickingState] = useState(false);
  /** The team already kept on this phone, if any, and the name typed for it. */
  const [team, setTeam] = useState<MyTeam | null>(null);
  const [teamName, setTeamName] = useState('');

  useEffect(() => {
    void loadProfile(db).then((saved) => saved && setP(saved));
    void currentTeam(db).then((t) => {
      setTeam(t);
      if (t) setTeamName(t.name);
    });
  }, [db]);

  const scorekeeping = p.industries.includes(SCOREKEEPING);
  // Paperwork: every picked industry but scorekeeping. With nothing picked, the forms questions stay.
  const paperwork = p.industries.filter((i) => i !== SCOREKEEPING);
  const asksForms = paperwork.length > 0 || !scorekeeping;
  const steps: Step[] = ['work', ...(asksForms ? (['goal', 'forms'] as const) : []), ...(scorekeeping ? (['team', 'scorebook'] as const) : [])];
  const at = Math.min(step, steps.length - 1);

  const suggestions = useMemo(() => suggestedForms({ ...p, industries: p.industries.filter((i) => i !== SCOREKEEPING) }, ready), [p]);

  /** The team named here: created (with any games already scanned under that name), or renamed. */
  const saveTeamName = async () => {
    const clean = teamName.trim().replace(/\s+/g, ' ');
    if (!scorekeeping || !clean) return;
    const now = Date.now();
    if (team) {
      if (team.name !== clean) await saveTeam(db, { ...team, name: clean, updatedAt: now });
      return;
    }
    const made: MyTeam = { id: newId(), name: clean, aliases: [], createdAt: now, updatedAt: now };
    await saveTeam(db, made);
    await setCurrentTeam(db, made.id);
    for (const g of claimGames(await listGames(db), made, now)) await saveGame(db, g);
  };

  const finish = async (then?: () => void) => {
    // Forms ticked from industries the user later unticked are dropped.
    const keys = new Set([...suggestions.map((s) => formKey(s.form)), ...(scorekeeping ? SCOREBOOKS.map(formKey) : [])]);
    await saveProfile(db, { ...p, forms: p.forms.filter((k) => keys.has(k)) });
    await saveTeamName();
    // Opened over home (first launch, or from More): go back to it.
    if (router.canGoBack()) router.back();
    else router.replace('/');
    then?.();
  };

  const toggle = <K extends 'industries' | 'forms'>(key: K, value: string) =>
    setP((x) => ({ ...x, [key]: x[key].includes(value) ? x[key].filter((v) => v !== value) : [...x[key], value] }));

  const pick = (selected: boolean) => [styles.choice, { borderColor: selected ? c.accent : c.border, backgroundColor: selected ? c.card : c.bg, borderWidth: selected ? 2 : 1 }];

  const questions: Record<Step, { title: string; lead: string; body: React.ReactNode; next: string }> = {
    work: {
      title: 'What kind of work do you do?',
      lead: 'Pick all that apply. InkStat puts those forms first.',
      body: (
        <View style={styles.grid}>
          {INDUSTRIES.map((ind) => {
            const on = p.industries.includes(ind.id);
            return (
              <Pressable key={ind.id} onPress={() => toggle('industries', ind.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[pick(on), styles.tile]}>
                <T style={styles.tileName}>{ind.name}</T>
                <T muted style={styles.tileSub}>{`${ind.forms.length} forms`}</T>
              </Pressable>
            );
          })}
        </View>
      ),
      next: p.industries.length ? 'Next' : 'Something else: skip',
    },
    goal: {
      title: scorekeeping ? 'What do you want InkStat to do with your other forms?' : 'What do you want InkStat to do?',
      lead: 'This decides how a read form is exported first. You can always export it any way.',
      body: (
        <View style={{ gap: space.sm }}>
          {GOALS.map((g) => (
            <Pressable key={g.id} onPress={() => setP((x) => ({ ...x, goal: x.goal === g.id ? null : (g.id as Goal) }))} accessibilityRole="radio" accessibilityState={{ checked: p.goal === g.id }} style={pick(p.goal === g.id)}>
              <T style={styles.tileName}>{g.label}</T>
              <T muted style={styles.tileSub}>{g.hint}</T>
            </Pressable>
          ))}
        </View>
      ),
      next: p.goal ? 'Next' : 'Something else: next',
    },
    forms: {
      title: 'Which of these forms do you use?',
      lead: 'Tick yours: they go on your home screen. Ready ones read right away; for the others, you photograph a blank and mark it once.',
      body: (
        <View style={{ gap: space.md }}>
          <Card style={styles.list}>
            <Pressable onPress={() => setPickingState((v) => !v)} accessibilityRole="button" style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <T style={styles.tileName}>My state</T>
                <T muted style={styles.tileSub}>{p.state ? `${stateName(p.state)}: its own versions first` : 'Many forms differ by state. Pick yours to see its version first.'}</T>
              </View>
              <T style={{ color: c.accent, fontFamily: fonts.bodySemiBold }}>{pickingState ? 'Done' : p.state ? 'Change' : 'Choose'}</T>
            </Pressable>
            {pickingState && (
              <ScrollView style={{ maxHeight: 260 }} nestedScrollEnabled>
                {[['', 'Any state'] as [string, string], ...STATES].map(([code, name]) => (
                  <Pressable
                    key={code || 'any'}
                    onPress={() => {
                      setP((x) => ({ ...x, state: code || null }));
                      setPickingState(false);
                    }}
                    style={({ pressed }) => [styles.stateRow, { borderTopColor: c.border, backgroundColor: pressed ? c.sunken : 'transparent' }]}>
                    <T style={{ fontFamily: (p.state ?? '') === code ? fonts.bodySemiBold : fonts.body }}>{name}</T>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </Card>
          {suggestions.length === 0 ? (
            <T muted>Pick your work on the first question to see its forms, or build a template for your own.</T>
          ) : (
            <Card style={styles.list}>
              {suggestions.map(({ industry, form }, i) => {
                const local = p.state && form.region === p.state;
                return (
                  <FormRow
                    key={formKey(form)}
                    form={form}
                    sub={`${form.publisher}${local ? ' · your state' : ''}${paperwork.length > 1 ? ` · ${industry.name}` : ''}`}
                    on={p.forms.includes(formKey(form))}
                    first={i === 0}
                    onPress={() => toggle('forms', formKey(form))}
                  />
                );
              })}
            </Card>
          )}
          <Pressable onPress={() => void finish(() => router.push('/builder'))} accessibilityRole="button" hitSlop={8}>
            <T style={{ color: c.accent, fontFamily: fonts.bodySemiBold }}>Mine isn’t here: build a template ›</T>
          </Pressable>
        </View>
      ),
      next: scorekeeping ? 'Next' : 'Done',
    },
    team: {
      title: 'Which team do you keep the book for?',
      lead: 'InkStat keeps its box scores, record and leaders. Call it whatever you like; you can change it any time.',
      body: (
        <View style={{ gap: space.sm }}>
          <TextInput
            value={teamName}
            onChangeText={setTeamName}
            placeholder="e.g. Beacon Hill JV Girls"
            placeholderTextColor={c.muted}
            autoCapitalize="words"
            returnKeyType="done"
            accessibilityLabel="Team name"
            style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.card }]}
          />
          <T muted style={styles.tileSub}>
            Each scan, InkStat finds your team on the page by this name, or by the name it’s written under on the sheet, which it learns.
          </T>
        </View>
      ),
      next: teamName.trim() ? 'Next' : 'Later: next',
    },
    scorebook: {
      title: 'Which scorebook do you use?',
      lead: 'These are built in: InkStat recognises them from a photo. Using another book? Scan a game anyway: InkStat asks you to show it the page once.',
      body: (
        <Card style={styles.list}>
          {SCOREBOOKS.map((form, i) => (
            <FormRow key={formKey(form)} form={form} sub={form.summary} on={p.forms.includes(formKey(form))} first={i === 0} onPress={() => toggle('forms', formKey(form))} />
          ))}
        </Card>
      ),
      next: 'Done',
    },
  };
  const q = questions[steps[at]];
  const last = at === steps.length - 1;

  return (
    <View style={[base.screen, { backgroundColor: c.bg }]}>
      <Stack.Screen options={{ title: `Set up InkStat · ${at + 1} of ${steps.length}` }} />
      <ScrollView contentContainerStyle={[base.content, { paddingBottom: 140 }]}>
        <T style={styles.question}>{q.title}</T>
        <T muted style={styles.lead}>{q.lead}</T>
        {q.body}
      </ScrollView>
      <View style={[styles.footer, { backgroundColor: c.bg, borderTopColor: c.border, paddingBottom: space.md + insets.bottom }]}>
        <View style={[base.row, { gap: space.sm }]}>
          {at > 0 && (
            <View style={{ flex: 1 }}>
              <Button title="Back" kind="secondary" onPress={() => setStep(at - 1)} />
            </View>
          )}
          <View style={{ flex: 2 }}>
            <Button title={q.next} onPress={() => (last ? void finish() : setStep(at + 1))} />
          </View>
        </View>
        <Pressable onPress={() => void finish()} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center' }}>
          <T muted style={{ fontFamily: fonts.bodySemiBold }}>Skip setup</T>
        </Pressable>
      </View>
    </View>
  );
}

/** A form to tick: its name, a line under it, and whether InkStat can read it yet. */
function FormRow({ form, sub, on, first, onPress }: { form: KnownForm; sub: string; on: boolean; first: boolean; onPress: () => void }) {
  const c = useColors();
  const isReady = !!form.templateId && ready(form.templateId);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={({ pressed }) => [styles.row, { borderTopColor: c.border, borderTopWidth: first ? 0 : 1, backgroundColor: pressed ? c.sunken : 'transparent' }]}>
      <View style={[styles.tick, { borderColor: on ? c.accent : c.muted, backgroundColor: on ? c.accent : 'transparent' }]}>
        {on && (
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={c.accentText} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 12.5l4.5 4.5L19 7.5" />
          </Svg>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={styles.tileName}>{form.name}</T>
        <T muted style={styles.tileSub}>{sub}</T>
      </View>
      {isReady ? <Badge tone="ok" label="Ready" /> : <Badge tone="waiting" label="Build" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, fontSize: 17, fontFamily: fonts.bodySemiBold },
  question: { fontSize: 22, fontFamily: fonts.headingBold, letterSpacing: -0.2 },
  lead: { fontSize: 15, lineHeight: 21 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: { borderRadius: radius.md, padding: space.md, gap: 2 },
  tile: { width: '48.5%', minHeight: 84, justifyContent: 'center' },
  tileName: { fontSize: 15, fontFamily: fonts.bodySemiBold },
  tileSub: { fontSize: 13, lineHeight: 18 },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: 14, paddingVertical: 12, minHeight: 60, borderTopWidth: 0 },
  stateRow: { paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1 },
  tick: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, gap: space.sm, borderTopWidth: 1 },
});

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { seasonFor, teamSeason, type MyTeam, type TeamSeason } from '@inkstat/basketball';
import { formKey, INDUSTRIES, LIBRARY, type KnownForm } from '@inkstat/forms';

import { READ_IN_PROGRESS_KEY, clearSetting, deleteRead, getSetting, listReads, type SavedRead } from '@/db';
import { currentTeam, listGames } from '@/db/basketball';
import { activeModel, type ActiveModel } from '@/engine/host';
import { deleteImages } from '@/lib/files';
import { loadProfile } from '@/lib/profile';
import { Badge, Button, Card, T } from '@/ui/components';
import { useDialog } from '@/ui/Dialog';
import { Logo } from '@/ui/Logo';
import { base, fonts, space, useColors } from '@/ui/theme';
import { useLightStatusBar } from '@/ui/useLightStatusBar';

const when = (t: number) =>
  new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Home: scan a form, and every form read on this phone. */
export default function Home() {
  const db = useSQLiteContext();
  const c = useColors();
  const dialog = useDialog();
  useLightStatusBar();
  const [reads, setReads] = useState<SavedRead[]>([]);
  const [model, setModel] = useState<ActiveModel | null>(null);
  const [killedMidRead, setKilledMidRead] = useState(false);
  /** The forms the user said they use, from onboarding. */
  const [mine, setMine] = useState<KnownForm[]>([]);
  /** Scorekeeping: shown when the user keeps a team's book (or picked Scorekeeping). */
  const [scorekeeping, setScorekeeping] = useState<{ team: MyTeam | null; season: TeamSeason | null } | null>(null);

  const load = useCallback(async () => {
    const [all, current, interrupted, profile] = await Promise.all([listReads(db), activeModel(db), getSetting(db, READ_IN_PROGRESS_KEY), loadProfile(db)]);
    // First launch: ask about the user's work before anything else.
    if (!profile) return router.push('/welcome');
    const known = INDUSTRIES.flatMap((i) => i.forms);
    setMine(profile.forms.map((k) => known.find((f) => formKey(f) === k)).filter((f): f is KnownForm => !!f));
    setReads(all);
    setModel(current);
    setKilledMidRead(interrupted !== null);
    const team = await currentTeam(db);
    if (team || profile.industries.includes('scorekeeping')) {
      const games = team ? (await listGames(db)).filter((g) => g.teamId === team.id) : [];
      // This season: that of the last game scanned (a misread year must not win).
      const latest = [...games].sort((a, b) => b.createdAt - a.createdAt)[0];
      const season = latest?.season ?? seasonFor(null);
      setScorekeeping({ team, season: team ? teamSeason(games.filter((g) => g.season === season), team.id) : null });
    } else setScorekeeping(null);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const remove = async (r: SavedRead) => {
    const ok = await dialog.confirm({
      title: 'Delete this read?',
      subject: { label: r.template.name, value: when(r.createdAt) },
      body: 'Its data and photo are deleted from this phone.',
      confirm: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteRead(db, r.id);
    deleteImages(r.id);
    void load();
  };

  const more = () =>
    dialog.actions('More', [
      { label: 'Form templates', hint: 'Built-in forms and your own', onPress: () => router.push('/templates') },
      ...(scorekeeping
        ? [
            { label: 'Season stats and export', hint: 'Every player, CSV', onPress: () => router.push('/season') },
            { label: 'Scorebooks', hint: 'The scorebooks InkStat knows, and teaching it yours', onPress: () => router.push('/scorebooks') },
          ]
        : []),
      { label: 'Your work and forms', hint: 'Change which forms come first', onPress: () => router.push('/welcome') },
      { label: 'Reading model', hint: model?.name, onPress: () => router.push('/models') },
      { label: 'Account', hint: 'Sign in', onPress: () => router.push('/account') },
    ]);

  const needsModel = !!model && !model.ready;

  return (
    <View style={[base.screen, { backgroundColor: c.bg }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: c.header }}>
        <View style={styles.header}>
          <View style={[styles.logoChip, { backgroundColor: c.bg }]}>
            <Logo size={22} />
          </View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={[base.content, { paddingHorizontal: space.md, paddingBottom: 120 }]}>
        {killedMidRead && (
          <Card style={{ backgroundColor: c.errorBg, borderColor: c.error }}>
            <T style={[base.h2, { color: c.error }]}>Reading was interrupted</T>
            <T>
              Android closed InkStat while it was reading a form, almost always because the phone ran low on memory. Close
              other apps and try again.
              {model?.approxRamBytes ? ` ${model.name} needs about ${(model.approxRamBytes / 1e9).toFixed(1)} GB free.` : ''}
            </T>
            <Button
              title="OK"
              kind="secondary"
              onPress={() => {
                setKilledMidRead(false);
                void clearSetting(db, READ_IN_PROGRESS_KEY);
              }}
            />
          </Card>
        )}
        {needsModel && (
          <Card style={{ backgroundColor: c.warnBg, borderColor: c.warnLine }}>
            <T style={base.h2}>Download the reading model</T>
            <T>InkStat reads forms entirely on this phone. It needs a one-time download of {model.name} first. Use Wi-Fi.</T>
            <Button title="Set up model" onPress={() => router.push('/models')} />
          </Card>
        )}

        {scorekeeping && <MyTeamCard team={scorekeeping.team} season={scorekeeping.season} needsModel={needsModel} />}

        {mine.length > 0 && (
          <Card style={styles.list}>
            <View style={styles.listHead}>
              <T style={[base.h2, { flex: 1 }]}>Your forms</T>
              <Pressable onPress={() => router.push('/welcome')} accessibilityRole="button" hitSlop={8}>
                <T style={{ color: c.accent, fontFamily: fonts.bodySemiBold, fontSize: 14 }}>Change</T>
              </Pressable>
            </View>
            {mine.map((f) => (
              <MyForm key={formKey(f)} form={f} />
            ))}
          </Card>
        )}

        {reads.length === 0 ? (
          <Card>
            <T style={base.h2}>Photograph a paper form, get its data</T>
            <T muted style={{ lineHeight: 21 }}>
              InkStat recognises the form, reads every box and table on this phone, checks the numbers against the form’s own
              rules, and exports JSON, CSV or YAML.
            </T>
            <Pressable onPress={() => router.push('/templates')} accessibilityRole="button" hitSlop={8}>
              <T style={{ color: c.accent, fontFamily: fonts.bodySemiBold }}>See the forms it knows ›</T>
            </Pressable>
          </Card>
        ) : (
          <Card style={styles.list}>
            <View style={styles.listHead}>
              <T style={[base.h2, { flex: 1 }]}>Forms read</T>
              <T muted style={{ fontSize: 13 }}>{String(reads.length)}</T>
            </View>
            {reads.map((r) => (
              <ReadRow key={r.id} read={r} onDelete={() => void remove(r)} />
            ))}
          </Card>
        )}
        {reads.length > 0 && <T muted style={base.small}>Press and hold a form to delete it.</T>}
      </ScrollView>

      {/* Bottom bar: the scan button sits in the middle, raised. */}
      <SafeAreaView edges={['bottom']} style={[styles.bottom, { backgroundColor: c.card, borderTopColor: c.border }]}>
        <View style={styles.bottomRow}>
          <Pressable style={styles.bottomItem} onPress={() => router.push('/templates')} accessibilityRole="button">
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M5 3h10l4 4v14H5zM15 3v4h4M8 11h8M8 15h8M8 19h5" />
            </Svg>
            <Text style={[styles.bottomLabel, { color: c.accent }]}>Templates</Text>
          </Pressable>
          <Pressable style={styles.bottomItem} onPress={() => router.push(needsModel ? '/models' : '/scan')} accessibilityRole="button" accessibilityLabel="Scan a form">
            <View style={[styles.fab, { backgroundColor: c.accent }]}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={c.accentText} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
                <Path d="M7 12h10" />
              </Svg>
            </View>
            <Text style={[styles.bottomLabel, { color: c.text }]}>Scan a form</Text>
          </Pressable>
          <Pressable style={styles.bottomItem} onPress={more} accessibilityRole="button">
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round">
              <Path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3.5} />
            </Svg>
            <Text style={[styles.bottomLabel, { color: c.muted }]}>More</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

/** Scorekeeping on Home: the team's record and last games, and a way to scan the next one. */
function MyTeamCard({ team, season, needsModel }: { team: MyTeam | null; season: TeamSeason | null; needsModel: boolean }) {
  const c = useColors();
  if (!team) {
    return (
      <Card>
        <T style={base.h2}>Keep your team’s book</T>
        <T muted style={{ lineHeight: 21 }}>
          Photograph the scorebook after a game. InkStat reads both teams’ pages, checks the numbers add up, and keeps
          your team’s box scores, record and leaders.
        </T>
        <Button title="Set up your team" onPress={() => router.push('/team-setup')} />
      </Card>
    );
  }
  const record = season ? `${season.wins}–${season.losses}${season.ties ? `–${season.ties}` : ''}` : '0–0';
  const streak = season?.streak;
  const recent = (season?.results ?? []).slice(0, 3);
  return (
    <Card style={styles.list}>
      <Pressable
        onPress={() => router.push('/team')}
        accessibilityRole="button"
        accessibilityLabel={`${team.name}, record ${record}, open`}
        style={({ pressed }) => [styles.listHead, { backgroundColor: pressed ? c.sunken : 'transparent', paddingVertical: space.sm }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontSize: 17, fontFamily: fonts.bodyBold, color: c.text }}>
            {team.name}
          </Text>
          <T muted style={{ fontSize: 13 }}>
            {`${record}${streak ? ` · ${streak.kind === 'W' ? 'won' : streak.kind === 'L' ? 'lost' : 'tied'} ${streak.count > 1 ? `${streak.count} in a row` : 'the last game'}` : ''}`}
          </T>
        </View>
        <T style={{ color: c.accent, fontFamily: fonts.bodySemiBold, fontSize: 14 }}>My team ›</T>
      </Pressable>
      {recent.map(({ game, us, them, opponent, outcome }) => (
        <Pressable
          key={game.id}
          onPress={() => router.push({ pathname: '/game/[id]', params: { id: game.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${outcome === 'W' ? 'Win' : outcome === 'L' ? 'Loss' : outcome === 'T' ? 'Tie' : 'Game'} against ${opponent ?? 'opponent'}`}
          style={({ pressed }) => [styles.row, { borderTopColor: c.border, backgroundColor: pressed ? c.sunken : 'transparent', minHeight: 48 }]}>
          <Text style={{ width: 18, fontFamily: fonts.bodyBold, color: outcome === 'W' ? c.ok : outcome === 'L' ? c.error : c.muted }}>{outcome ?? '–'}</Text>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, fontFamily: fonts.bodySemiBold, color: c.text }}>{`vs ${opponent ?? 'Opponent'}`}</Text>
          <T muted style={{ fontSize: 14 }}>{us !== null && them !== null ? `${us}–${them}` : (game.date ?? '')}</T>
        </Pressable>
      ))}
      <View style={[styles.row, { borderTopColor: c.border, gap: space.sm }]}>
        <View style={{ flex: 1 }}>
          <Button title="Scan a game" onPress={() => router.push(needsModel ? '/models' : '/game/scan')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Season" kind="secondary" onPress={() => router.push('/season')} />
        </View>
      </View>
    </Card>
  );
}

/** One of the user's forms: a ready template opens to read it; others open the builder. */
function MyForm({ form }: { form: KnownForm }) {
  const c = useColors();
  const ready = !!form.templateId && LIBRARY.some((t) => t.id === form.templateId);
  return (
    <Pressable
      onPress={() =>
        ready
          ? router.push({ pathname: '/template/[id]', params: { id: form.templateId! } })
          : router.push({ pathname: '/builder', params: { name: form.name, source: form.source ?? '' } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${form.name}, ${ready ? 'ready' : 'build a template'}`}
      style={({ pressed }) => [styles.row, { borderTopColor: c.border, backgroundColor: pressed ? c.sunken : 'transparent' }]}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontFamily: fonts.bodySemiBold, color: c.text }}>
          {form.name}
        </Text>
        <T muted style={{ fontSize: 13 }}>{form.publisher}</T>
      </View>
      {ready ? <Badge tone="ok" label="Ready" /> : <Badge tone="waiting" label="Build" />}
    </Pressable>
  );
}

function ReadRow({ read, onDelete }: { read: SavedRead; onDelete: () => void }) {
  const c = useColors();
  const failed = read.checks.filter((x) => x.status === 'fail').length;
  const issues = read.data.issues.length;
  const rows = Object.values(read.data.tables).reduce((n, t) => n + t.length, 0);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/read/[id]', params: { id: read.id } })}
      onLongPress={onDelete}
      accessibilityRole="button"
      accessibilityLabel={`${read.template.name}, ${when(read.createdAt)}`}
      style={({ pressed }) => [styles.row, { borderTopColor: c.border, backgroundColor: pressed ? c.sunken : 'transparent' }]}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontFamily: fonts.bodySemiBold, color: c.text }}>
          {read.template.name}
        </Text>
        <T muted style={{ fontSize: 13 }}>{`${when(read.createdAt)}${rows ? ` · ${rows} row${rows === 1 ? '' : 's'}` : ''}`}</T>
      </View>
      {failed > 0 ? (
        <Badge tone="error" label={`${failed} check${failed === 1 ? '' : 's'} failed`} />
      ) : issues > 0 ? (
        <Badge tone="warn" label={`${issues} to look at`} />
      ) : (
        <Badge tone="ok" label="Checks pass" />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: space.lg, paddingTop: space.xs, paddingBottom: space.sm, flexDirection: 'row' },
  logoChip: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
  listHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, minHeight: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, minHeight: 60 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
  bottomRow: { flexDirection: 'row', height: 64, alignItems: 'flex-end', paddingBottom: 6 },
  bottomItem: { flex: 1, alignItems: 'center', gap: 2, minHeight: 48, justifyContent: 'flex-end' },
  bottomLabel: { fontFamily: fonts.bodySemiBold, fontSize: 11.5 },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -30,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});

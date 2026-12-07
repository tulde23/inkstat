import { File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Image } from 'react-native';

import type { DocumentTemplate, ExtractionProgress } from '@inkstat/ocr-engine';
import { applyBlanks, applyRecheck, blankPlan, documentFor, LIBRARY, mergeRuns, readForm, recheckPlan, splitPlan, recognize, runChecks, templateForPhoto, tickCells, type FormMatch, type FormTemplate, type Ink } from '@inkstat/forms';

import { isUsable, recognizeSheet } from '@inkstat/basketball';

import { READ_IN_PROGRESS_KEY, clearSetting, listTemplates, saveRead, setSetting, type SavedRead } from '@/db';
import { listScorebooks } from '@/db/basketball';
import { extract, getActiveModelId } from '@/engine/host';
import { keepImage, newId } from '@/lib/files';

import { measureInk, recognizePageText } from '../../modules/page-text';

/** Built-in templates plus the user's own: the user's first, so their edits win. */
export async function allTemplates(db: SQLiteDatabase): Promise<FormTemplate[]> {
  const mine = await listTemplates(db);
  const replaced = new Set(mine.map((t) => t.builtinId).filter(Boolean));
  return [...mine, ...LIBRARY.filter((t) => !replaced.has(t.id))];
}

/** Which form a photo is, from its printed words; null when nothing matches well enough. */
export async function recognizePhoto(db: SQLiteDatabase, uri: string): Promise<{ match: FormMatch | null; words: number; scorebook: boolean }> {
  const lines = (await recognizePageText(uri).catch(() => null)) ?? [];
  const match = recognize(lines, await allTemplates(db));
  console.log(`[scan] recognised: ${match ? `${match.template.id} ${match.match.inliers}/${match.match.total}` : `nothing (${lines.length} lines)`}`);
  // A scorebook is read as a game: a built-in one, or one the user showed InkStat.
  let scorebook = !!match && isScorebookTemplate(match.template);
  if (!match && lines.length) {
    const r = recognizeSheet(lines, (await listScorebooks(db)).filter(isUsable));
    scorebook = r.kind === 'sure' || r.kind === 'partly';
  }
  return { match, words: lines.length, scorebook };
}

/** Built-in basketball scorebooks are read by the game flow, not as a plain form. */
export const isScorebookTemplate = (t: FormTemplate) => (t.builtinId ?? t.id).startsWith('bb-');

// Bundled made-up filled-in copies of the built-in forms, to try a template without paper.
const SAMPLES: Record<string, number> = {
  'ridot-tf2': require('../../assets/samples/ridot-tf2.jpg'),
  'la-dotd-0740': require('../../assets/samples/la-dotd-0740.jpg'),
  'mn-cooling-log': require('../../assets/samples/mn-cooling-log.jpg'),
  'ridot-tf4': require('../../assets/samples/ridot-tf4.jpg'),
  'nd-ifta-16921': require('../../assets/samples/nd-ifta-16921.jpg'),
  'sc-ust-d3184': require('../../assets/samples/sc-ust-d3184.jpg'),
  'usda-rup': require('../../assets/samples/usda-rup.jpg'),
  'in-pool-12279': require('../../assets/samples/in-pool-12279.jpg'),
  'nws-b91': require('../../assets/samples/nws-b91.jpg'),
  'cdc-universal-temp': require('../../assets/samples/cdc-universal-temp.jpg'),
  'or-gw-disinfection': require('../../assets/samples/or-gw-disinfection.jpg'),
};

export const hasSample = (templateId: string) => templateId in SAMPLES;

/**
 * A template lined up with a photo of its form by the printed words, as a read does:
 * a sample is a photo, not the flat blank page the boxes were measured on.
 */
export async function alignedTo(t: FormTemplate, uri: string): Promise<FormTemplate> {
  return templateForPhoto(t, await recognizePageText(uri).catch(() => null)).template;
}

/** The sample photo as a file the reader can crop. */
export async function samplePhoto(templateId: string): Promise<string> {
  const src = Image.resolveAssetSource(SAMPLES[templateId])?.uri ?? '';
  if (src.startsWith('file:')) return src;
  const dest = new File(Paths.cache, `sample-${templateId}.jpg`);
  if (dest.exists) dest.delete();
  // Development builds serve assets from Metro; release builds need expo-asset for this.
  if (/^https?:/.test(src)) return (await File.downloadFileAsync(src, dest)).uri;
  throw new Error('Samples are only available in development builds for now.');
}

export interface ReadStatus {
  text: string;
  fraction: number;
  /** The photo, the plan and the crop being read, for the reading animation. */
  uri: string;
  doc: DocumentTemplate | null;
  progress: ExtractionProgress | null;
}

/**
 * Read a photo with a template: line the template up with the photo's printed
 * labels, read every box and table, check, and save. Returns the saved read.
 */
export async function readPhoto(
  db: SQLiteDatabase,
  template: FormTemplate,
  photo: string,
  onStatus: (s: ReadStatus) => void,
  signal?: AbortSignal,
): Promise<SavedRead> {
  const id = newId();
  // If Android kills InkStat for memory mid-read, nothing in JS runs; this marker lets
  // the next launch say what happened.
  await setSetting(db, READ_IN_PROGRESS_KEY, String(Date.now()));
  try {
    const uri = keepImage(photo, id, 'page');
    onStatus({ text: 'Lining the template up with the photo…', fraction: 0, uri, doc: null, progress: null });
    const lines = await recognizePageText(uri).catch(() => null);
    const { template: lined, aligned: ok } = templateForPhoto(template, lines);
    let aligned = lined;
    console.log(`[scan] ${template.id}: ${ok ? 'aligned by printed labels' : 'as saved'}`);
    // Tick boxes are measured for ink rather than read, where this build of the app can.
    const cells = tickCells(aligned);
    const measured = await measureInk(uri, cells.map((c) => c.rect));
    const ink: Ink | undefined = measured ? Object.fromEntries(cells.map((c, i) => [c.id, measured[i]])) : undefined;
    if (cells.length) console.log(`[scan] ${cells.length} cells ${ink ? 'measured for ink' : 'left to the model'}`);
    const doc = documentFor(aligned, { ink: !!ink });
    const modelId = await getActiveModelId(db);
    const t0 = Date.now();
    let run = await extract(modelId, uri, doc, {
      signal,
      onModelLoad: (f) => onStatus({ text: 'Loading the reading model…', fraction: f * 0.05, uri, doc, progress: null }),
      onProgress: (p) => {
        if (p.phase !== 'writing') console.log(`[scan] ${p.phase} ${p.done + 1}/${p.total} ${p.regionId}#${p.tileIndex} +${Date.now() - t0}ms`);
        const label = doc.regions.find((r) => r.id === p.regionId)?.label ?? '';
        const within = p.phase === 'finished' ? 1 : p.phase === 'looking' ? 0.05 : 0.4 + 0.6 * Math.min(1, p.tokens / Math.max(1, p.maxTokens * 0.6));
        onStatus({ text: `Reading ${label}`, fraction: 0.05 + 0.95 * ((p.done + within) / Math.max(1, p.total)), uri, doc, progress: p });
      },
    });
    for (const r of run.results) console.log(`[scan] raw ${r.regionId}#${r.tileIndex}: ${r.raw.replace(/\s+/g, ' ').slice(0, 800)}`);
    // Passes where values slipped into the wrong column: read again a column at a time.
    const split = splitPlan(aligned, run, { ink: !!ink });
    if (split) {
      const n = split.doc.regions.length;
      const again = await extract(modelId, uri, split.doc, {
        signal,
        onProgress: (p) => {
          if (p.phase === 'finished') console.log(`[scan] split ${p.done + 1}/${p.total} ${p.regionId} +${Date.now() - t0}ms`);
          onStatus({ text: `Reading ${n} ${n === 1 ? 'column' : 'columns'} again`, fraction: (p.done + (p.phase === 'finished' ? 1 : 0.5)) / Math.max(1, p.total), uri, doc: split.doc, progress: p });
        },
      });
      for (const r of again.results) console.log(`[scan] raw ${r.regionId}#${r.tileIndex}: ${r.raw.replace(/\s+/g, ' ').slice(0, 600)}`);
      console.log(`[scan] split: ${split.drop.join(', ')} read again as ${n} columns`);
      run = mergeRuns(run, again, split.drop);
      aligned = split.template;
    }
    let data = readForm(aligned, run, Date.now(), ink);
    let seconds = (run.finishedAt - run.startedAt) / 1000;
    // A second look, with more of the page around it, at single values that came back blank.
    const blanks = blankPlan(aligned, data);
    if (blanks) {
      const doc = blanks.doc;
      const n = blanks.doc.regions.length;
      const again = await extract(modelId, uri, doc, {
        signal,
        onProgress: (p) => onStatus({ text: `Looking again at ${n} blank ${n === 1 ? 'value' : 'values'}`, fraction: (p.done + (p.phase === 'finished' ? 1 : 0.5)) / Math.max(1, p.total), uri, doc, progress: p }),
      });
      for (const r of again.results) console.log(`[scan] raw ${r.regionId}: ${r.raw.replace(/\s+/g, ' ').slice(0, 300)}`);
      const filled = applyBlanks(aligned, data, blanks, again);
      console.log(`[scan] blanks: ${n} asked again, ${filled.filled} filled`);
      data = filled.data;
      seconds += (again.finishedAt - again.startedAt) / 1000;
    }
    // A second look at the values failed checks point to: kept only where it fixes one.
    const plan = recheckPlan(aligned, data, runChecks(aligned, data));
    if (plan) {
      const n = plan.doc.regions.length;
      const again = await extract(modelId, uri, plan.doc, {
        signal,
        onProgress: (p) => {
          if (p.phase === 'finished') console.log(`[scan] recheck ${p.done + 1}/${p.total} ${p.regionId} +${Date.now() - t0}ms`);
          onStatus({ text: `Checking ${n} ${n === 1 ? 'value' : 'values'} again`, fraction: (p.done + (p.phase === 'finished' ? 1 : 0.5)) / Math.max(1, p.total), uri, doc: plan.doc, progress: p });
        },
      });
      for (const r of again.results) console.log(`[scan] raw ${r.regionId}: ${r.raw.replace(/\s+/g, ' ').slice(0, 300)}`);
      const fixed = applyRecheck(aligned, data, plan, again);
      console.log(`[scan] recheck: ${plan.failed.length} failed, ${n} asked again, ${fixed.changed} changed`);
      data = fixed.data;
      seconds += (again.finishedAt - again.startedAt) / 1000;
    }
    const now = Date.now();
    const saved: SavedRead = {
      id,
      template: aligned,
      photoUri: uri,
      data,
      checks: runChecks(aligned, data),
      modelId: run.modelId,
      seconds: Math.round(seconds),
      createdAt: now,
      updatedAt: now,
    };
    await saveRead(db, saved);
    console.log(`[scan] saved ${template.id} in ${saved.seconds}s`);
    return saved;
  } finally {
    await clearSetting(db, READ_IN_PROGRESS_KEY);
  }
}

import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

import type { NormRect, TextLine } from '@inkstat/ocr-engine';

interface NativePageText {
  recognize(uri: string): Promise<TextLine[]>;
  ink?(uri: string, rects: NormRect[]): Promise<number[]>;
}

const native: NativePageText | null =
  Platform.OS === 'android' ? requireOptionalNativeModule<NativePageText>('PageText') : null;

/** Text on a page photo with where it is (fractions of the image), or null where unsupported. */
export async function recognizePageText(uri: string): Promise<TextLine[] | null> {
  if (!native) return null;
  try {
    return await native.recognize(uri);
  } catch {
    return null;
  }
}

/**
 * The share of ink in each cell of a page photo (fractions of the image), for
 * measuring tick boxes; null where unsupported (an app build from before this existed).
 */
export async function measureInk(uri: string, rects: NormRect[]): Promise<number[] | null> {
  if (!native?.ink || !rects.length) return null;
  try {
    return await native.ink(uri, rects);
  } catch {
    return null;
  }
}

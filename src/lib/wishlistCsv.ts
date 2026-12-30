import type { WishlistDay } from '../types';
import { isDay } from './ourGame';

export class CsvError extends Error {}

const splitLine = (line: string, separator: string): string[] => {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (char === separator && !quoted) {
      cells.push(cell);
      cell = '';
    } else cell += char;
  }
  return [...cells, cell].map((value) => value.trim());
};

const readDay = (value: string): string | null => {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  // Türkçe Excel'de açılıp kaydedilen dosya
  const dotted = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  return dotted ? `${dotted[3]}-${dotted[2].padStart(2, '0')}-${dotted[1].padStart(2, '0')}` : null;
};

const readCount = (value: string | undefined): number => {
  if (!value) return 0;
  const count = Number(value);
  if (!Number.isInteger(count)) throw new CsvError('Dosyadaki sayılar okunamadı. Steamworks’ten yeniden indirip açmadan yükleyin.');
  return Math.abs(count);
};

const HEADER_SEARCH = 15;

/** Steamworks'ün günlük istek listesi dosyası. Steam bazen bütün oyunları tek dosyada verir. */
export const parseWishlistCsv = (text: string): Map<string, WishlistDay[]> => {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const headerAt = lines.slice(0, HEADER_SEARCH).findIndex((line) => /datelocal/i.test(line));
  if (headerAt < 0) throw new CsvError('Bu dosya Steamworks’ün istek listesi dosyasına benzemiyor.');

  const header = lines[headerAt];
  const separator = [',', ';', '\t'].sort((a, b) => header.split(b).length - header.split(a).length)[0];
  const names = splitLine(header, separator).map((name) => name.toLowerCase().replace(/[^a-z]/g, ''));
  const column = (name: string) => names.indexOf(name);
  const [date, game, adds, deletes, bought, gifts] = [
    'datelocal', 'game', 'adds', 'deletes', 'purchasesandactivations', 'gifts',
  ].map(column);
  if (adds < 0 || deletes < 0) {
    throw new CsvError('Bu, istek listesinin başka bir raporu. Günlük eklenen ve silinenleri gösteren dosyayı indirin.');
  }

  const games = new Map<string, Map<string, WishlistDay>>();
  for (const line of lines.slice(headerAt + 1)) {
    if (!line.trim()) continue;
    const cells = splitLine(line, separator);
    const day = readDay(cells[date] ?? '');
    if (!day || !isDay(day)) {
      if (/\d/.test(cells[date] ?? '')) throw new CsvError('Dosyadaki tarihler okunamadı. Steamworks’ten yeniden indirip açmadan yükleyin.');
      continue; // toplam satırı gibi günü olmayan satır
    }
    const name = cells[game] ?? '';
    const rows = games.get(name) ?? new Map<string, WishlistDay>();
    const row = rows.get(day) ?? { id: day, adds: 0, deletes: 0, bought: 0 };
    rows.set(day, {
      id: day,
      adds: row.adds + readCount(cells[adds]),
      deletes: row.deletes + readCount(cells[deletes]),
      bought: row.bought + readCount(cells[bought]) + readCount(cells[gifts]),
    });
    games.set(name, rows);
  }
  if (games.size === 0) throw new CsvError('Dosyada gün bulunamadı.');
  return new Map([...games].map(([name, rows]) => [name, [...rows.values()].sort((a, b) => a.id.localeCompare(b.id))]));
};

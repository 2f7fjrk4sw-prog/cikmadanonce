import type { TeamDoc } from '../types';
import type { TeamCloudApi } from './teamCloud';
import { deepEqual, mergeDocs } from './teamMerge';
import { backupDoc, loadBase, loadDoc, saveBase, saveDoc, type StoredDoc } from './teamStore';

const strip = ({ updatedAt: _updatedAt, ...doc }: StoredDoc): TeamDoc => doc;

/** Bu cihazda buluta henüz gitmemiş değişiklik var mı? */
export const hasUnsyncedEdits = (id: string): boolean => {
  const local = loadDoc(id);
  const base = loadBase(id);
  return !!local && (!base || !deepEqual(strip(local), base.doc));
};

/**
 * Bir ekibi bulutla eşitler. İki taraftaki değişiklikleri birleştirir ve
 * buluta yalnızca sürüm değişmediyse yazar; kimsenin kaydı ezilmez.
 */
export const syncTeam = async (
  api: TeamCloudApi,
  id: string,
  onLocalChange: (doc: TeamDoc) => void,
  /** Çıkış yapıldıysa ya da ekip kaldırıldıysa false döner; geç gelen yanıt hiçbir şey yazmaz. */
  isCurrent: () => boolean = () => true
): Promise<'synced' | 'missing' | 'cancelled'> => {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const remote = await api.get(id);
    if (!isCurrent()) return 'cancelled';
    if (!remote) return 'missing';

    // Buradan bir sonraki await'e kadar araya başka bir düzenleme giremez.
    const base = loadBase(id);
    if (base && remote.version < base.version) continue; // başka sekme daha yenisini almış
    const stored = loadDoc(id);
    const local = stored ? strip(stored) : null;

    let merged: TeamDoc;
    if (!local) {
      merged = remote.doc;
    } else if (base) {
      merged = mergeDocs(base.doc, local, remote.doc);
    } else {
      // Ortak geçmişi bilinmeyen yerel kayıt, ekibin verisini ezemez; bu cihazda yedeklenir.
      merged = remote.doc;
      if (!deepEqual(local, remote.doc)) backupDoc(id);
    }

    saveBase(id, { version: remote.version, doc: remote.doc });
    if (!local || !deepEqual(merged, local)) {
      saveDoc(id, merged);
      onLocalChange(merged);
    }
    if (deepEqual(merged, remote.doc)) return 'synced';

    const saved = await api.update(id, remote.version, merged);
    if (!isCurrent()) return 'cancelled';
    if (!saved) continue; // araya başka biri kaydetti: yeniden al ve birleştir
    // Başka sekme bu arada daha yeni sürümü aldıysa onu geriye düşürme.
    if ((loadBase(id)?.version ?? 0) > saved.version) continue;
    saveBase(id, { version: saved.version, doc: saved.doc });
    if (!hasUnsyncedEdits(id)) return 'synced';
  }
  throw new Error('Kayıt çakışması sürüyor, birazdan yeniden denenecek.');
};

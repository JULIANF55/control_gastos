import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { getTodayISO } from './format.js';
import { exportFullBackup, importFullBackup } from '../db/database.js';

/**
 * Exporta toda la base de datos SQLite (incluyendo Mi moto, CDTs, Metas, Julifor3D)
 * a un archivo JSON 100% offline. En Android lo guarda en Documents y ofrece compartirlo.
 */
export async function exportBackupToFile() {
  const data = await exportFullBackup();
  const json = JSON.stringify(data, null, 2);
  const fileName = `JFinanzas-backup-${getTodayISO()}.json`;

  if (Capacitor.isNativePlatform()) {
    // Guardar copia en Cache para compartir con total compatibilidad Android 16 (API 36)
    const cacheRes = await Filesystem.writeFile({
      path: fileName,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });

    // También intentar guardar una copia persistente en Documents/JFinanzas
    let savedDocs = false;
    try {
      await Filesystem.writeFile({
        path: `JFinanzas/${fileName}`,
        data: json,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      savedDocs = true;
    } catch {
      savedDocs = false;
    }

    try {
      await Share.share({
        title: 'Copia de seguridad JFinanzas',
        text: `Respaldo local completo de JFinanzas (${fileName})`,
        url: cacheRes.uri,
        dialogTitle: 'Guardar o compartir copia de seguridad',
      });
    } catch {
      // El usuario puede cerrar el diálogo de compartir sin error fatal
    }

    return {
      fileName,
      savedLocation: savedDocs ? `Documentos/JFinanzas/${fileName}` : fileName,
      counts: summarizeBackup(data),
    };
  }

  // Fallback web
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    fileName,
    savedLocation: fileName,
    counts: summarizeBackup(data),
  };
}

export function summarizeBackup(data) {
  const t = data?.tables || {};
  return {
    accounts: (t.accounts || []).length,
    planned: (t.planned_items || []).length,
    transactions: (t.transactions || []).length,
    goals: (t.goals || []).length,
    products3d: (t.products_3d || []).length,
    motoLogs: (t.moto_logs || []).length,
  };
}

export function parseBackupFileText(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('El archivo JSON está dañado o mal formateado');
  }
  if (!parsed || parsed.app !== 'JFinanzas' || !parsed.tables) {
    throw new Error('Este archivo no corresponde a una copia de seguridad de JFinanzas');
  }
  return parsed;
}

export async function restoreBackupPayload(payload) {
  await importFullBackup(payload);
}

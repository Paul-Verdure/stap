import type { AccountExport } from "@stap/core/api-types";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import { apiFetch } from "./api";

/* ===========================================================================
   GDPR export: fetch, write to a cache folder of its own, hand to the share
   sheet, delete. The file holds the whole journal, so it must not linger:
   - iOS resolves once the sheet is closed and the receiver has its copy, so
     the file goes right away;
   - Android resolves when the chooser returns, possibly before the receiving
     app has read the file, so it goes at the next export, app start or
     sign-out (see AuthProvider).
=========================================================================== */

const exportDir = () => new Directory(Paths.cache, "exports");

export function clearExports(): void {
  try {
    const dir = exportDir();
    if (dir.exists) dir.delete();
  } catch {
    // Best effort: the OS also purges the cache folder on its own.
  }
}

export async function shareDataExport(dialogTitle: string): Promise<void> {
  const data = await apiFetch<AccountExport>("/api/v1/account/export");
  clearExports();
  try {
    const dir = exportDir();
    dir.create({ intermediates: true });
    const file = new File(dir, `stap-export-${data.exportedAt.slice(0, 10)}.json`);
    await file.write(JSON.stringify(data, null, 2));
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      UTI: "public.json",
      dialogTitle,
    });
  } finally {
    if (Platform.OS === "ios") clearExports();
  }
}

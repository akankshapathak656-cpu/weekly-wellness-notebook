import type { Entry } from './journal';

const SHEET_TITLE = 'MindSpace Journal';
const ENTRIES_TAB = 'Entries';
const PREFS_TAB = 'Preferences';

export type SheetPreferences = {
  reminder: boolean;
  time: string;
  aiIncludeNotes: boolean;
  anonymizeNotes: boolean;
  localOnlyMode: boolean;
};

async function apiFetch(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google API error (${res.status}): ${text}`);
  }
  return res.json();
}

export async function findOrCreateSpreadsheet(token: string): Promise<string> {
  const query = encodeURIComponent(
    `name='${SHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
  );
  const search = await apiFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&orderBy=modifiedTime desc`,
    token
  );

  if (search.files && search.files.length > 0) {
    return search.files[0].id as string;
  }

  const created = await apiFetch('https://sheets.googleapis.com/v4/spreadsheets', token, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: SHEET_TITLE },
      sheets: [
        { properties: { title: ENTRIES_TAB } },
        { properties: { title: PREFS_TAB } },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId as string;

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          {
            range: `${ENTRIES_TAB}!A1:F1`,
            values: [['id', 'date', 'mood', 'note', 'tags', 'updated_at']],
          },
          {
            range: `${PREFS_TAB}!A1:F2`,
            values: [
              ['reminder', 'time', 'aiIncludeNotes', 'anonymizeNotes', 'localOnlyMode', 'updated_at'],
              ['false', '20:00', 'true', 'false', 'false', new Date().toISOString()],
            ],
          },
        ],
      }),
    }
  );

  return spreadsheetId;
}

export async function loadSheetData(
  token: string,
  spreadsheetId: string
): Promise<{ entries: Entry[]; preferences: SheetPreferences | null }> {
  const data = await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=${ENTRIES_TAB}!A2:F500&ranges=${PREFS_TAB}!A2:F2`,
    token
  );

  const entryRows: string[][] = data.valueRanges?.[0]?.values || [];
  const entries: Entry[] = entryRows
    .filter((r) => r[1] && r[2])
    .map((r) => ({
      id: r[0] || `sheet-${r[1]}`,
      date: r[1],
      mood: Number(r[2]) || 3,
      note: r[3] || '',
      tags: r[4]
        ? r[4]
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      demo: false,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const prefRow: string[] | undefined = data.valueRanges?.[1]?.values?.[0];
  const preferences: SheetPreferences | null = prefRow
    ? {
        reminder: prefRow[0] === 'true',
        time: prefRow[1] || '20:00',
        aiIncludeNotes: prefRow[2] !== 'false',
        anonymizeNotes: prefRow[3] === 'true',
        localOnlyMode: prefRow[4] === 'true',
      }
    : null;

  return { entries, preferences };
}

export async function saveEntriesToSheet(
  token: string,
  spreadsheetId: string,
  entries: Entry[]
): Promise<void> {
  const realEntries = entries.filter((e) => !e.demo);
  const now = new Date().toISOString();
  const rows = [
    ['id', 'date', 'mood', 'note', 'tags', 'updated_at'],
    ...realEntries.map((e) => [e.id, e.date, String(e.mood), e.note, e.tags.join(', '), now]),
  ];

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${ENTRIES_TAB}!A1:F500:clear`,
    token,
    { method: 'POST' }
  );

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${ENTRIES_TAB}!A1?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ range: `${ENTRIES_TAB}!A1`, values: rows }),
    }
  );
}

export async function savePreferencesToSheet(
  token: string,
  spreadsheetId: string,
  prefs: SheetPreferences
): Promise<void> {
  const rows = [
    ['reminder', 'time', 'aiIncludeNotes', 'anonymizeNotes', 'localOnlyMode', 'updated_at'],
    [
      String(prefs.reminder),
      prefs.time,
      String(prefs.aiIncludeNotes),
      String(prefs.anonymizeNotes),
      String(prefs.localOnlyMode),
      new Date().toISOString(),
    ],
  ];

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${PREFS_TAB}!A1?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ range: `${PREFS_TAB}!A1`, values: rows }),
    }
  );
}

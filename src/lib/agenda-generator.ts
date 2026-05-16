import type { AgendaTopic, MeetingAgenda, Stakeholder } from "./types";

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const ROLE_KEYWORDS =
  /\b(CEO|CTO|CFO|COO|VP|Director|Manager|Lead|Engineer|Designer|PM|Product Manager|Stakeholder|Client|Sponsor|Facilitator|Owner)\b/gi;

const STAKEHOLDER_SECTION =
  /(?:attendees?|participants?|stakeholders?|team|people|present|invited)[:\s-]*\n?([\s\S]*?)(?=\n\s*\n|\n#|\n\d+\.|\n[-*•]|$)/i;

const HEADING_REGEX = /^(?:#{1,3}\s+|[A-Z][A-Za-z0-9\s/&-]{3,50}:?\s*$)/;
const BULLET_REGEX = /^[\s]*(?:[-*•]|\d+[.)])\s+(.+)$/;

function uid(): string {
  return crypto.randomUUID();
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
}

function formatTime(h: number, m: number): string {
  return `${pad(h)}:${pad(m)}`;
}

function parseStartTime(input: string): string {
  const match = input.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return "09:00";
  const h = Math.min(23, parseInt(match[1], 10));
  const m = Math.min(59, parseInt(match[2], 10));
  return formatTime(h, m);
}

function extractTitle(text: string, fileName: string): string {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const firstHeading = lines.find((l) => l.startsWith("#"));
  if (firstHeading) return firstHeading.replace(/^#+\s*/, "").slice(0, 80);

  const titleLine = lines.find(
    (l) =>
      /meeting|agenda|review|sync|standup|kickoff|workshop/i.test(l) &&
      l.length < 100
  );
  if (titleLine) return titleLine.replace(/[:#]+$/, "").trim();

  const base = fileName.replace(/\.[^.]+$/, "");
  return base
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractStakeholders(text: string): Stakeholder[] {
  const found = new Map<string, Stakeholder>();

  const sectionMatch = text.match(STAKEHOLDER_SECTION);
  const sectionText = sectionMatch?.[1] ?? text;

  const emails = [...new Set(text.match(EMAIL_REGEX) ?? [])];
  emails.forEach((email) => {
    const local = email.split("@")[0];
    const name = local
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    found.set(email, { id: uid(), name, email });
  });

  const lines = sectionText.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > 120) continue;

    const bullet = trimmed.match(BULLET_REGEX);
    const content = (bullet?.[1] ?? trimmed).replace(/^[-*•]\s*/, "");

    const nameRole = content.match(
      /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)(?:\s*[-–(,]\s*(.+))?/
    );
    if (nameRole) {
      const [, name, role] = nameRole;
      const key = name.toLowerCase();
      if (!found.has(key)) {
        found.set(key, { id: uid(), name: name.trim(), role: role?.trim() });
      }
      continue;
    }

    const atMatch = content.match(/^@?([A-Za-z][\w.-]+)/);
    if (atMatch && content.length < 40) {
      const handle = atMatch[1];
      const name = handle.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      if (!found.has(handle)) {
        found.set(handle, { id: uid(), name });
      }
    }
  }

  const roleMatches = text.match(ROLE_KEYWORDS);
  if (found.size === 0 && roleMatches) {
    const uniqueRoles = [...new Set(roleMatches.map((r) => r.toLowerCase()))];
    uniqueRoles.slice(0, 6).forEach((role) => {
      const name = role.replace(/\b\w/g, (c) => c.toUpperCase());
      found.set(role, { id: uid(), name, role: name });
    });
  }

  if (found.size === 0) {
    ["Facilitator", "Project Lead", "Team Representative"].forEach((name) => {
      found.set(name, { id: uid(), name, role: "TBD" });
    });
  }

  return Array.from(found.values()).slice(0, 12);
}

function extractTopics(text: string): { title: string; description?: string; weight: number }[] {
  const lines = text.split("\n");
  const topics: { title: string; description?: string; weight: number }[] = [];
  let current: { title: string; description: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const desc = current.description.join(" ").trim();
    topics.push({
      title: current.title.slice(0, 120),
      description: desc.slice(0, 300) || undefined,
      weight: Math.max(1, current.title.length + desc.length),
    });
    current = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }

    const bullet = line.match(BULLET_REGEX);
    if (bullet) {
      flush();
      current = { title: bullet[1].trim(), description: [] };
      continue;
    }

    if (HEADING_REGEX.test(line) && line.length < 80) {
      flush();
      const title = line.replace(/^#+\s*/, "").replace(/:$/, "").trim();
      if (title.length > 2 && !/^(attendees|participants|notes)$/i.test(title)) {
        current = { title, description: [] };
      }
      continue;
    }

    if (current && line.length < 200) {
      current.description.push(line);
    }
  }
  flush();

  if (topics.length === 0) {
    const paragraphs = text
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter((p) => p.length > 20 && p.length < 500);

    paragraphs.slice(0, 8).forEach((p, i) => {
      const sentence = p.split(/[.!?]/)[0]?.trim() ?? p;
      topics.push({
        title: sentence.slice(0, 100) || `Topic ${i + 1}`,
        description: p.length > sentence.length ? p : undefined,
        weight: p.length,
      });
    });
  }

  if (topics.length === 0) {
    [
      "Welcome & objectives",
      "Key updates",
      "Discussion items",
      "Decisions & next steps",
      "Wrap-up",
    ].forEach((title) => topics.push({ title, weight: 1 }));
  }

  return topics.slice(0, 12);
}

function allocateDurations(
  topics: { title: string; description?: string; weight: number }[],
  totalMinutes: number
): number[] {
  const totalWeight = topics.reduce((s, t) => s + t.weight, 0);
  const raw = topics.map((t) => (t.weight / totalWeight) * totalMinutes);
  const mins = raw.map((m) => Math.max(5, Math.round(m / 5) * 5));

  let diff = totalMinutes - mins.reduce((a, b) => a + b, 0);
  let i = 0;
  while (diff !== 0 && topics.length > 0) {
    const idx = i % mins.length;
    if (diff > 0) {
      mins[idx] += 5;
      diff -= 5;
    } else if (mins[idx] > 5) {
      mins[idx] -= 5;
      diff += 5;
    }
    i++;
    if (i > 200) break;
  }

  return mins;
}

export interface GenerateOptions {
  startTime?: string;
  durationMinutes?: number;
  fileName?: string;
}

export function generateAgendaFromText(
  text: string,
  options: GenerateOptions = {}
): MeetingAgenda {
  const startTime = parseStartTime(options.startTime ?? "09:00");
  const totalDurationMinutes = options.durationMinutes ?? 60;
  const stakeholders = extractStakeholders(text);
  const rawTopics = extractTopics(text);
  const durations = allocateDurations(rawTopics, totalDurationMinutes);

  let cursor = startTime;
  const topics: AgendaTopic[] = rawTopics.map((t, i) => {
    const durationMinutes = durations[i] ?? 10;
    const start = cursor;
    const end = addMinutes(cursor, durationMinutes);
    cursor = end;
    return {
      id: uid(),
      title: t.title,
      description: t.description,
      durationMinutes,
      startTime: start,
      endTime: end,
      owner: stakeholders[i % stakeholders.length]?.name,
    };
  });

  return {
    title: extractTitle(text, options.fileName ?? "Meeting"),
    date: new Date().toISOString().split("T")[0],
    startTime,
    totalDurationMinutes,
    stakeholders,
    topics,
    sourceFileName: options.fileName,
  };
}

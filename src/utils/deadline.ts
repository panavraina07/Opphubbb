import { Opportunity } from '../types/opportunity';

export type DeadlineUrgency =
  | 'urgent'
  | 'soon'
  | 'upcoming'
  | 'ongoing'
  | 'closed'
  | 'unknown';

export interface DeadlineInfo {
  urgency: DeadlineUrgency;
  badgeText: string;
  daysLeft: number | null;
  targetDate: Date | null;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Parses common OppHubb deadline formats:
 * - "25 December 2026" / "4 Sept 2026"
 * - "2026-12-25"
 * - "July–November 2026" (uses end of range)
 * - "Ongoing" / "Open for 2026"
 */
export function parseDeadlineDate(raw?: string): Date | null {
  if (!raw) return null;
  const text = raw.trim();
  if (!text) return null;

  // ISO format YYYY-MM-DD
  const isoMatch = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
  }

  // Day Month Year: "4 September 2026", "15 Dec 2026"
  const dmyMatch = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = MONTHS[dmyMatch[2].toLowerCase()];
    const year = Number(dmyMatch[3]);
    if (month !== undefined) {
      return new Date(year, month, day);
    }
  }

  // Month Range + Year: "July–November 2026" or "August-September 2026"
  const rangeMatch = text.match(
    /([A-Za-z]+)\s*[–-]\s*([A-Za-z]+)\s+(\d{4})/
  );
  if (rangeMatch) {
    const endMonth = MONTHS[rangeMatch[2].toLowerCase()];
    const year = Number(rangeMatch[3]);
    if (endMonth !== undefined) {
      // Last day of the end month
      return new Date(year, endMonth + 1, 0);
    }
  }

  // Single Month + Year: "January 2027"
  const myMatch = text.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (myMatch) {
    const month = MONTHS[myMatch[1].toLowerCase()];
    const year = Number(myMatch[2]);
    if (month !== undefined) {
      return new Date(year, month + 1, 0);
    }
  }

  return null;
}

export function getDeadlineInfo(
  deadline?: string,
  now: Date = new Date()
): DeadlineInfo {
  if (!deadline || !deadline.trim()) {
    return {
      urgency: 'unknown',
      badgeText: 'No deadline',
      daysLeft: null,
      targetDate: null,
    };
  }

  const lower = deadline.toLowerCase();
  if (lower.includes('ongoing') || lower.includes('open for')) {
    return {
      urgency: 'ongoing',
      badgeText: 'Open / Ongoing',
      daysLeft: null,
      targetDate: null,
    };
  }

  const target = parseDeadlineDate(deadline);
  if (!target) {
    return {
      urgency: 'unknown',
      badgeText: deadline,
      daysLeft: null,
      targetDate: null,
    };
  }

  const diffMs = startOfDay(target).getTime() - startOfDay(now).getTime();
  const daysLeft = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return {
      urgency: 'closed',
      badgeText: 'Closed',
      daysLeft,
      targetDate: target,
    };
  }
  if (daysLeft === 0) {
    return {
      urgency: 'urgent',
      badgeText: 'Ends today!',
      daysLeft: 0,
      targetDate: target,
    };
  }
  if (daysLeft <= 7) {
    return {
      urgency: 'urgent',
      badgeText: `Closing in ${daysLeft}d`,
      daysLeft,
      targetDate: target,
    };
  }
  if (daysLeft <= 30) {
    return {
      urgency: 'soon',
      badgeText: `${daysLeft}d left`,
      daysLeft,
      targetDate: target,
    };
  }
  return {
    urgency: 'upcoming',
    badgeText: `${daysLeft}d left`,
    daysLeft,
    targetDate: target,
  };
}

/**
 * Sorts opportunities by nearest active deadline first, then ongoing, then closed.
 */
export function sortByNearestDeadline(
  items: Opportunity[],
  now: Date = new Date()
): Opportunity[] {
  const rank = (item: Opportunity): [number, number] => {
    const info = getDeadlineInfo(item.deadline, now);
    if (info.daysLeft !== null && info.daysLeft >= 0) {
      return [0, info.daysLeft];
    }
    if (info.urgency === 'ongoing') return [1, 0];
    if (info.urgency === 'unknown') return [2, 0];
    return [3, Math.abs(info.daysLeft ?? 9999)];
  };

  return [...items].sort((a, b) => {
    const [groupA, valA] = rank(a);
    const [groupB, valB] = rank(b);
    if (groupA !== groupB) return groupA - groupB;
    return valA - valB;
  });
}

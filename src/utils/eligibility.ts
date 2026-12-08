import { EducationLevel, Opportunity, StudentProfile } from '../types/opportunity';

export const EDUCATION_LEVELS: { key: EducationLevel; label: string }[] = [
  { key: 'all', label: 'All Levels' },
  { key: 'school', label: 'School (9–12)' },
  { key: 'diploma', label: 'Diploma / ITI' },
  { key: 'ug', label: 'UG / College' },
  { key: 'pg', label: 'PG / PhD' },
];

const LEVEL_PATTERNS: Record<Exclude<EducationLevel, 'all'>, RegExp> = {
  school: /\b(school|class|classes|10\/12|9–12|1–12|14–22)\b/i,
  diploma: /\b(diploma|iti|polytechnic|10\/12)\b/i,
  ug: /\b(ug|undergraduate|college|engineering|mbbs|iit|b\.?tech|14–22|all.*students)\b/i,
  pg: /\b(pg|postgraduate|phd|m\.?tech|iit-iim|all.*students)\b/i,
};

/**
 * Returns true if the opportunity aligns with the student's saved profile.
 */
export function matchesStudentProfile(
  item: Opportunity,
  profile: StudentProfile
): boolean {
  const haystack = [item.eligibility, item.details, item.tag, item.title]
    .filter(Boolean)
    .join(' ');

  if (profile.womenSchemesOnly) {
    const womenMatch = /\b(women|girl|girls|female)\b/i.test(haystack);
    if (!womenMatch) return false;
  }

  if (profile.needBasedEligible) {
    const needMatch = /\b(income|need-based|ecss|welfare|scholarship|stipend)\b/i.test(
      haystack
    );
    if (!needMatch) return false;
  }

  if (profile.educationLevel !== 'all') {
    const pattern = LEVEL_PATTERNS[profile.educationLevel];
    const generalOpen = /\b(open for all|all.*students|all.*college)\b/i.test(
      haystack
    );
    if (!pattern.test(haystack) && !generalOpen) {
      return false;
    }
  }

  return true;
}

export type CategoryKey =
  | 'scholarship'
  | 'internship'
  | 'hackathon'
  | 'workshop'
  | 'competition'
  | 'government';

export type CategoryFilter = 'all' | CategoryKey;

export type SortOption = 'default' | 'deadline' | 'title';

export type EducationLevel = 'all' | 'school' | 'diploma' | 'ug' | 'pg';

export interface StudentProfile {
  name: string;
  educationLevel: EducationLevel;
  needBasedEligible: boolean;
  womenSchemesOnly: boolean;
  interests: CategoryKey[];
}

export interface Opportunity {
  id: string;
  category: CategoryKey;
  tag: string;
  title: string;
  organization: string;
  eligibility?: string;
  amount?: string;
  deadline?: string;
  details?: string;
  apply_url: string;
  source?: string;
  created_at?: string;
  isCustom?: boolean;
}

export interface AutoSyncStatus {
  enabled: boolean;
  lastSyncedAt: string | null;
  lastAddedCount: number;
  lastSourceSummary: string;
}

export interface NewOpportunityInput {
  category: CategoryKey;
  tag: string;
  title: string;
  organization: string;
  eligibility?: string;
  amount?: string;
  deadline?: string;
  details?: string;
  apply_url: string;
}

export type NotificationType = 'both' | 'deadline_reminders' | 'new_opportunities';

export interface AlertPreferences {
  email: string;
  fields: CategoryKey[];
  notification_type: NotificationType;
  updated_at?: string;
}

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  pluralLabel: string;
  description: string;
  icon: string; // FontAwesome5 icon name
  sectionNumber: string;
}

export type DataSource = 'supabase' | 'remote' | 'local';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface BackendHealthResult {
  ok: boolean;
  totalOpportunities?: number;
  totalCategories?: number;
  message: string;
}

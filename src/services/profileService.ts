import AsyncStorage from '@react-native-async-storage/async-storage';
import { StudentProfile } from '../types/opportunity';

const PROFILE_STORAGE_KEY = '@opphub_student_profile';

export const DEFAULT_PROFILE: StudentProfile = {
  name: '',
  educationLevel: 'all',
  needBasedEligible: false,
  womenSchemesOnly: false,
  interests: ['scholarship', 'internship', 'hackathon'],
};

export async function getStudentProfile(): Promise<StudentProfile> {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveStudentProfile(
  profile: StudentProfile
): Promise<StudentProfile> {
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

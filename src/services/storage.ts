import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PROFILE } from '../data/items';
import type { PlayerProfile } from '../types/game';

const STORAGE_KEY = 'void_warden_profile_v1';

export async function loadPlayerProfile(): Promise<PlayerProfile> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      ownedItems: Array.isArray(parsed.ownedItems) && parsed.ownedItems.length > 0
        ? parsed.ownedItems
        : DEFAULT_PROFILE.ownedItems,
      equipped: {
        ...DEFAULT_PROFILE.equipped,
        ...(parsed.equipped || {}),
      },
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function savePlayerProfile(profile: PlayerProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage write errors on restricted devices
  }
}

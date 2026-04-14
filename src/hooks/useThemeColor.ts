import { useStore } from '../store';
import { GROUPS } from '../lib/constants';

export function useThemeColor() {
  const { userProfile } = useStore();
  const group = GROUPS.find(g => g.name === userProfile.selectedGroup);
  return group?.color || '#ec4899'; // Default to pink
}

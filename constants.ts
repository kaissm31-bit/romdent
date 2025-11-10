
import { ScanType } from './types';

export const REWARD_POINTS_MAP: Record<ScanType, number> = {
  [ScanType.CT]: 3,
  [ScanType.INDIVIDUAL_PERIAPICALS]: 1,
  [ScanType.ORTHODONTICS]: 5,
  [ScanType.PANORAMIC]: 1,
  [ScanType.PERIAPICAL_SURVEY]: 2,
  [ScanType.BITE_WINGS_X2]: 1,
  [ScanType.BITE_WINGS_X4]: 2,
  [ScanType.STATUS_PARAL_TECH]: 2,
  [ScanType.TMJ]: 2,
  [ScanType.CPL_PA]: 2,
  [ScanType.CPL_LAT]: 2,
};

export const REWARD_LEVELS = {
    PLATINUM: { points: 100, name: 'Platinum' },
    GOLD: { points: 50, name: 'Gold' },
    SILVER: { points: 25, name: 'Silver' },
    BRONZE: { points: 10, name: 'Bronze' },
};

// Held items. Like abilities, these are flags the engine reads.
export interface Item {
  name: string;
  text: string;
  /** heals this share every turn */
  graze?: number;
  /** multiplies a stat but locks the holder into one move */
  choice?: 'atk' | 'spa' | 'spe';
  /** more damage, for a cut of HP each time */
  rage?: boolean;
  /** heals this much once, at half HP */
  snack?: number;
  /** cures a status problem once */
  cure?: boolean;
  /** hurts anything that touches the holder */
  thorns?: number;
  /** survives one knockout hit from full HP */
  sash?: boolean;
  crit?: boolean;
  /** undoes lowered stats once */
  restore?: boolean;
  /** super-effective moves hit 20% harder */
  expert?: boolean;
}
export const ITEMS: Record<string, Item> = {
  'krill-ration': { name: 'Krill Ration', text: 'Heals a little every turn.', graze: 1 / 16 },
  'barbed-hook': { name: 'Barbed Hook', text: 'Attack x1.5, but only one move until it switches.', choice: 'atk' },
  'glow-jig': { name: 'Glow Jig', text: 'Sp. Atk x1.5, but only one move until it switches.', choice: 'spa' },
  'racing-fin': { name: 'Racing Fin', text: 'Speed x1.5, but only one move until it switches.', choice: 'spe' },
  'chum-bucket': { name: 'Chum Bucket', text: 'Moves hit 30% harder, at 1/10 HP a time.', rage: true },
  'emergency-roe': { name: 'Emergency Roe', text: 'Heals 1/4 HP once, below half.', snack: 0.25 },
  'cleaner-shrimp': { name: 'Cleaner Shrimp', text: 'Cures one status problem.', cure: true },
  'urchin-shell': { name: 'Urchin Shell', text: 'Touching the holder costs 1/8 HP.', thorns: 1 / 8 },
  'lucky-scale': { name: 'Lucky Scale', text: 'Survives one knockout hit from full HP.', sash: true },
  'shark-tooth': { name: 'Shark Tooth', text: 'Critical hits more often.', crit: true },
  'white-pearl': { name: 'White Pearl', text: 'Undoes lowered stats once.', restore: true },
  'treble-hook': { name: 'Treble Hook', text: 'Super-effective moves hit 20% harder.', expert: true },
};

// What a fish looks like, as data. The renderer (render.ts) turns one of these
// into every sprite the game needs: front, back, icon and swim frames.
//
// Coordinates: `u` runs along the body from the snout (0) to the tail root (1).
// `v` runs from the belly (-1) to the back (+1). Heights and widths are fractions
// of the body length, measured from the centre line.

export type Curve = [number, number][];

/** Colour patterns painted on the skin, in order (later ones cover earlier ones). */
export type Pattern =
  /** vertical bars, like a perch */
  | { k: 'bars'; col: string; n: number; from: number; to: number; w: number; v0?: number; v1?: number; wob?: number; lean?: number; taper?: number }
  /** a lengthwise stripe */
  | { k: 'stripe'; col: string; v: number; w: number; from?: number; to?: number; wob?: number; freq?: number }
  /** round spots on a jittered grid */
  | { k: 'spots'; col: string; n: number; r: number; from?: number; to?: number; v0?: number; v1?: number; seed?: number; ring?: string }
  /** irregular patches; `cover` 0..1 is how much of the area they fill */
  | { k: 'blotch'; col: string; scale: number; cover: number; from?: number; to?: number; v0?: number; v1?: number; seed?: number }
  /** a net of scale edges */
  | { k: 'scales'; col: string; n: number; from?: number; to?: number; v0?: number; v1?: number }
  /** one ellipse, e.g. a false eye or a gill patch */
  | { k: 'dot'; col: string; u: number; v: number; r: number; rv?: number; ring?: string }
  /** a block of colour between two u positions (head caps, tail bands), with an optional slant */
  | { k: 'zone'; col: string; from: number; to: number; v0?: number; v1?: number; lean?: number; wob?: number };

export interface Fin {
  /** where it is rooted: along the back, along the belly, on the flank, or at the tail root */
  at: 'top' | 'bot' | 'side' | 'tail';
  /** root start and end along the body (ignored for the tail) */
  u?: [number, number];
  /** side fins: height of the root on the flank */
  v?: number;
  /** how far it sticks out at each point along the root; t runs 0 (front, or bottom of the tail) to 1 (back, or top of the tail) */
  h: Curve;
  /** how much the tips lean backward, per unit of height */
  sweep?: number;
  /** tail only: total height of the tail at its tips */
  span?: number;
  /** side fins: how far they stand out from the flank (0 flat, 1 straight out) and how far they droop (-) or lift (+) */
  out?: number;
  lift?: number;
  /** side fins: how much the tip edge fans out compared with the root */
  fan?: number;
  col: string;
  /** colour of the outer edge, and how much of the fin it takes */
  edge?: string;
  edgeW?: number;
  /** rays drawn as darker lines */
  rays?: number;
  /** saw-tooth edge: number of spines and how deep the notches are */
  spikes?: number;
  notch?: number;
  spots?: { col: string; n: number; r: number };
  bars?: { col: string; n: number };
  /** side fins: draw only the one facing us */
  one?: boolean;
  /** side fins: how much they flap (wings: about 0.35) */
  flap?: number;
  /** side fins: the wings of a ray. They run into the body without a seam, bulge by this much and are lit like a body */
  disc?: number;
  /** disc only: darker or lighter clouds on the skin */
  mott?: { col: string; scale: number; cover: number };
}

export type Extra =
  /** a thin line, e.g. a whisker, from (u,v) in screen-ish body axes */
  | { k: 'whisker'; u: number; v: number; dx: number; dy: number; dz?: number; curl?: number; col?: string; both?: boolean }
  /** a glowing lure on a stalk */
  | { k: 'lure'; u: number; dx: number; dy: number; col: string; r: number }
  /** a sword / bill growing from the snout; `w` makes it wide and flat, `teeth` turns it into a saw */
  | { k: 'bill'; len: number; h: number; col: string; v?: number; drop?: number; w?: number; teeth?: number }
  /** a hammer-shaped head */
  | { k: 'hammer'; u: number; w: number; len: number; h: number; col: string; /** a shovel, like a bonnethead's */ round?: boolean }
  /** a leafy or spiky appendage at (u, v) with an angle in degrees (90 = straight up) */
  | { k: 'leaf'; u: number; v: number; ang: number; len: number; w: number; col: string; z?: number }
  /** body-wide spines, like a porcupinefish */
  | { k: 'spines'; n: number; len: number; col: string; from?: number; to?: number }
  /** a rounded lump on the body */
  | { k: 'lump'; u: number; v: number; r: number; col?: string }
  /** a round sucking mouth full of teeth, like a lamprey's */
  | { k: 'sucker'; r: number; col: string; in: string; tooth: string }
  /** a pair of fleshy horns, like a manta */
  | { k: 'horns'; len: number; w: number; col: string };

export interface ArtSpec {
  /** sprite length in pixels for the front view (about 40 for tiny fish, 88 for giants) */
  px: number;
  /** extra yaw in degrees; higher turns the face more toward us */
  yaw?: number;
  /** extra pitch in degrees; positive shows more of the back */
  pitch?: number;
  roll?: number;
  /** centre line as points; a straight line if left out (seahorses and eels need one) */
  spine?: [number, number][];
  top: Curve;
  bot: Curve;
  /** half-width */
  wid: Curve;
  /** cross-section: 2 is an ellipse, higher is boxier, lower is more diamond-shaped */
  sq?: number;
  /** back, flank and belly colours, and where they change over */
  back: string;
  side: string;
  belly: string;
  split?: [number, number];
  pats?: Pattern[];
  fins: Fin[];
  extras?: Extra[];
  eye: { u: number; v: number; r: number; iris: string; ring?: string; slit?: boolean; both?: boolean; mood?: 'fierce' | 'sleepy' };
  /** flatfish: the second eye, on the same side */
  eye2?: { u: number; v: number };
  /** jaw: mouth corner position, how far it hangs open (degrees) and teeth per side */
  mouth: { u: number; v: number; /** how high the lips meet at the snout, in v; the line runs from there to the corner */ tip?: number; open?: number; teeth?: number; in?: string; tooth?: number; lip?: string; /** two long fangs standing up from the lower jaw: how long */ fangs?: number };
  /** gill slits: position and count (1 for bony fish, 5 for sharks) */
  gill?: { u: number; n?: number; h?: number };
  /** swim style: side-to-side amplitude, how many waves fit along the body, and an up-down wave for serpents */
  swim?: { amp?: number; waves?: number; yamp?: number };
  /** what the skin is like: scales that catch the light (default), smooth (sharks, catfish, eels) or bony plates */
  skin?: 'scaly' | 'smooth' | 'plated';
  /** scale size: 1 is normal, 2 is twice as big (tarpon, carp), 0.6 very fine (trout) */
  scale?: number;
  /** a faint line of pores along the flank; on for scaly fish unless switched off */
  line?: boolean;
  /** shininess 0..1: adds a bright highlight band */
  shine?: number;
}

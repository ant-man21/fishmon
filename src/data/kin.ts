// Families of fish, the way people who fish talk about them. For finding your
// own fish again: the first one that fits counts, so every fish has exactly one.
// The last takes what is left, so look here after adding fish (tests/pond.test.ts
// says when something that does not live at a reef ends up there).
import type { Species } from './species.ts';

/** `short` is for buttons. */
export interface Kin { id: string; short: string; name: string; fits: (s: Species) => boolean }
const k = (id: string, short: string, name: string, re: RegExp): Kin => ({ id, short, name, fits: (s) => re.test(s.id) });
export const KIN: Kin[] = [
  k('bass', 'BASS', 'BASS', /-bass$/),
  k('sunfish', 'SUNFISH', 'SUNFISH AND CRAPPIE', /bluegill|pumpkinseed|crappie|warmouth|(green|longear)-sunfish/),
  k('pike', 'PIKE', 'PIKE AND PICKEREL', /pike(?!minnow)|pickerel|muskellunge|alaska-blackfish/),
  k('trout', 'TROUT', 'TROUT AND SALMON', /(?<!sea)trout$|salmon$|char$|grayling|whitefish|taimen|sheefish|dolly-varden|cisco/),
  k('catfish', 'CATFISH', 'CATFISH', /catfish|bullhead|stonecat|piraiba|sorubim|pleco|candiru/),
  k('carp', 'CARP', 'CARP AND MINNOWS', /carp$|koi|goldfish|shiner|chub|buffalo|mahseer|white-sucker|danio|loach|pikeminnow/),
  k('fossil', 'FOSSILS', 'GAR, STURGEON AND FOSSILS', /gar$|bowfin|sturgeon|paddlefish|lungfish|bichir|arowana|arapaima|coelacanth/),
  k('perch', 'PERCH', 'PERCH, WALLEYE AND DRUM', /perch|walleye|sauger|darter|drum$|croaker|seatrout|murray-cod|barramundi/),
  k('piranha', 'TROPICALS', 'PIRANHAS AND TROPICALS', /snakehead|puffer|elephantnose|archerfish|piranha|payara|dorado|tambaqui|trahira|tigerfish|tetra|marbled-hatchetfish|cavefish/),
  k('cichlid', 'CICHLIDS', 'CICHLIDS', /oscar|firemouth|^angelfish|discus|tilapia|frontosa/),
  k('shark', 'SHARKS', 'SHARKS', /shark$|hammerhead|bonnethead|great-white|mako|thresher|whitetip|wobbegong|ratfish/),
  k('ray', 'RAYS', 'RAYS', /(?<!mo)ray$|manta|torpedo|sawfish/),
  k('eel', 'EELS', 'EELS AND LAMPREYS', /eel$|lamprey|hagfish|moray|knifefish/),
  k('tuna', 'TUNA', 'TUNA, BILLFISH AND OPEN SEA', /tuna$|marlin|sailfish|swordfish|wahoo|mackerel|mahi|opah|ocean-sunfish/),
  k('cod', 'COD', 'COD AND COUSINS', /(atlantic|polar|saffron)-cod|pollock|burbot|toothfish|icefish|haddock|sablefish/),
  k('coast', 'JACKS', 'JACKS, SNOOK AND TARPON', /snook|tarpon|bonefish|permit|pompano|trevally|jack$|cobia|bluefish|barracuda|roosterfish/),
  k('grouper', 'SNAPPERS', 'SNAPPERS AND GROUPERS', /snapper|grouper|sheepshead|pinfish|tautog|hogfish|garibaldi|triggerfish/),
  k('bottom', 'BOTTOM', 'BOTTOM FISH', /flounder|halibut|goosefish|toadfish|stargazer|searobin|sculpin|rockcod|cabezon|lingcod|rockfish|stonefish|lionfish|frogfish|wolffish|fringehead|mudskipper|lumpfish|lumpsucker|irish-lord|greenling|naked-dragonfish/),
  k('small', 'SMALL FRY', 'SMALL FRY', /shad$|sardine|herring|smelt|grunion|mullet|flyingfish|mosquitofish|guppy|swordtail|stickleback|killifish|betta|eulachon|capelin|silverfish/),
  { id: 'deep', short: 'DEEP SEA', name: 'DEEP SEA', fits: (s) => s.water === 'DEEP' },
  { id: 'reef', short: 'REEF', name: 'REEF FISH', fits: () => true },
];
const had = new Map<string, string>();
export function kinOf(s: Species): string { let v = had.get(s.id); if (!v) had.set(s.id, (v = KIN.find((q) => q.fits(s))!.id)); return v; }

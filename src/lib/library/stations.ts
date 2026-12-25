import { maySee, topicById, type AreaId, type Curriculum, type Player, type Topic } from './curriculum'

/* TRAK-1002 (Play It Right, new look 7/15, index TRAK-1011): each area's topics sit under six stations, from the
   mockup's data.js. A station's name is in playItRight.json (`stations.<id>`), in every language. `art` (its prop) and
   `at` (its place on the pitch, in % from the pitch's left and top) are for the pitch in step 8 (TRAK-1018). An id may
   be kept in the browser by then, so it never changes once shipped. */

export const STATIONS = [
  { id: 'touch', area: 'tec', art: 'balls', at: [50, 43], topics: ['tec01', 'tec05', 'tec06'] },
  { id: 'onTheBall', area: 'tec', art: 'cones', at: [24, 17], topics: ['tec02', 'tec03', 'tec09'] },
  { id: 'passing', area: 'tec', art: 'board', at: [24, 64], topics: ['tec04', 'tec07'] },
  { id: 'shooting', area: 'tec', art: 'goal', at: [75, 17], topics: ['tec08', 'tec10'] },
  { id: 'duels', area: 'tec', art: 'duel', at: [76, 63], topics: ['tec11', 'tec12'] },
  { id: 'goalkeeper', area: 'tec', art: 'gloves', at: [50, 82], topics: ['tec13'] },
  { id: 'findSpace', area: 'tac', art: 'tac0', at: [26, 17], topics: ['tac01', 'tac02', 'tac04'] },
  { id: 'keepTheBall', area: 'tac', art: 'tac2', at: [74, 17], topics: ['tac03', 'tac05', 'tac13'] },
  { id: 'defendTogether', area: 'tac', art: 'tac5', at: [50, 43], topics: ['tac08', 'tac09', 'tac10', 'tac11'] },
  { id: 'winItBack', area: 'tac', art: 'tac3', at: [25, 63], topics: ['tac07', 'tac12', 'tac14'] },
  { id: 'buildFromTheBack', area: 'tac', art: 'tac1', at: [75, 63], topics: ['tac06', 'tac15'] },
  { id: 'restarts', area: 'tac', art: 'whistle', at: [50, 82], topics: ['tac16'] },
  { id: 'warmUp', area: 'phy', art: 'roll', at: [25, 17], topics: ['phy01', 'phy07'] },
  { id: 'strength', area: 'phy', art: 'mat', at: [75, 17], topics: ['phy02', 'phy03', 'phy04'] },
  { id: 'speedAndStamina', area: 'phy', art: 'poles', at: [50, 43], topics: ['phy05', 'phy06'] },
  { id: 'sleepAndFood', area: 'phy', art: 'bottle', at: [25, 63], topics: ['phy08', 'phy09', 'phy10'] },
  { id: 'restAndGrowing', area: 'phy', art: 'ladder', at: [75, 63], topics: ['phy11', 'phy12'] },
  { id: 'stayingSafe', area: 'phy', art: 'aid', at: [50, 82], topics: ['phy13', 'phy14', 'phy15'] },
  { id: 'keepWorking', area: 'att', art: 'target', at: [25, 18], topics: ['att01', 'att02', 'att11'] },
  { id: 'coolHead', area: 'att', art: 'bench', at: [74, 23], topics: ['att04', 'att05', 'att06'] },
  { id: 'learning', area: 'att', art: 'clip', at: [27, 43], topics: ['att07', 'att08', 'att09'] },
  { id: 'team', area: 'att', art: 'band', at: [74, 52], topics: ['att03', 'att10', 'att14', 'att19'] },
  { id: 'fairPlay', area: 'att', art: 'whistle', at: [27, 73], topics: ['att13', 'att16', 'att18'] },
  { id: 'offThePitch', area: 'att', art: 'bagkit', at: [73, 82], topics: ['att12', 'att15', 'att17'] },
] as const satisfies readonly { id: string; area: AreaId; art: string; at: readonly [number, number]; topics: readonly string[] }[]

export type Station = (typeof STATIONS)[number]

/** An area's stations with the topics this player may see, leaving out a station with none. */
export const stationsFor = (c: Curriculum, area: AreaId, player: Player) => STATIONS
  .filter(s => s.area === area)
  .map(station => ({ station, topics: station.topics.map(id => topicById(c, id)).filter((t): t is Topic => !!t && maySee(t, player)) }))
  .filter(s => s.topics.length > 0)

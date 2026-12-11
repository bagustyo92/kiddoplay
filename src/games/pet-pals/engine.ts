import type {
  PetEquippedAccessories,
  PetId,
  PetLabelLang,
  PetStationId,
} from '../../core/types';
import { getFoodSpec, getPetSpec, PET_PALS_FOODS } from './catalog';
import type {
  BathToolId,
  BentoRequestItem,
  CareToolId,
  CheekSmudge,
  PetEngineEvent,
  PetPalsState,
  PlayToolId,
  ToothBug,
} from './types';

export const PET_STAGE_WIDTH = 800;
export const PET_STAGE_HEIGHT = 560;

const PET_CENTER_X = 400;
const PET_BASE_Y = 310;

const HEALTHY_PRODUCE_IDS = ['strawberry', 'carrot', 'broccoli', 'apple', 'banana'] as const;
const HEALTHY_PROTEIN_IDS = ['fish', 'egg', 'cheese'] as const;
const HEALTHY_MAIN_IDS = ['onigiri', 'toast'] as const;

const BUG_COLORS = ['#9B5DE5', '#F15BB5', '#00BBF9', '#F4A261', '#74C69D'];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class PetPalsEngine {
  public state: PetPalsState;
  private nextId = 1;
  private rngSeed: number;

  constructor(
    petId: PetId = 'mochi',
    equipped: PetEquippedAccessories = { hat: null, face: null, neck: null },
    labelLang: PetLabelLang = 'off',
    seed = 42
  ) {
    this.rngSeed = seed || 42;
    this.state = this.createInitialState(petId, equipped, labelLang);
    this.resetAllStationsForNewCycle();
  }

  private rand(): number {
    // Deterministic Lehmer PRNG for repeatable tests & natural variety
    this.rngSeed = (this.rngSeed * 16807) % 2147483647;
    return (this.rngSeed - 1) / 2147483646;
  }

  private createInitialState(
    petId: PetId,
    equipped: PetEquippedAccessories,
    labelLang: PetLabelLang
  ): PetPalsState {
    return {
      stageWidth: PET_STAGE_WIDTH,
      stageHeight: PET_STAGE_HEIGHT,
      petId,
      station: 'bath',
      labelLang,
      equipped: { ...equipped },
      elapsed: 0,
      idleTimer: 0,

      petX: PET_CENTER_X,
      petY: PET_BASE_Y,
      petOffsetX: 0,
      petOffsetY: 0,
      petScaleX: 1,
      petScaleY: 1,
      petHopVelY: 0,
      mood: 'happy',
      moodTimer: 0,
      blinkTimer: 2.2,
      isBlinking: false,
      chewTimer: 0,
      sneezeCooldown: 0,
      sfxCooldown: 0,

      cursorX: PET_CENTER_X,
      cursorY: PET_BASE_Y,
      cursorActive: false,

      careHearts: 0,
      completedStationsThisCycle: [],
      needs: { bath: true, bento: true, care: true, play: true },
      stickyTeeth: false,

      bathTool: 'hand',
      dirtSpots: [],
      wetness: 0,
      soapBubbles: [],
      fluffiness: 0,
      bathHasBeenSoaped: false,
      bathDone: false,

      bentoSlots: [null, null, null, null],
      bentoRequest: [],
      bentoPhase: 'packing',
      bentoHadSweet: false,
      bentoDone: false,

      careTool: 'toothbrush',
      toothBugs: [],
      cheekSmudges: [],
      ouchieHealed: false,
      heartChecked: false,
      careDone: false,

      playTool: 'ball',
      lampDimmed: false,
      sleepProgress: 0,
      playProgress: 0,
      playBall: {
        active: false,
        x: 240,
        y: 380,
        vx: 0,
        vy: 0,
        radius: 30,
        rotation: 0,
        color: '#FF758F',
      },
      playDone: false,

      floatingBubbles: [],
      particles: [],
    };
  }

  public setPet(petId: PetId, equipped: PetEquippedAccessories): void {
    this.state.petId = petId;
    this.state.equipped = { ...equipped };
    this.state.careHearts = 0;
    this.state.completedStationsThisCycle = [];
    this.state.stickyTeeth = false;
    this.resetAllStationsForNewCycle();
    this.triggerHop(1.1);
  }

  public setEquipped(equipped: PetEquippedAccessories): void {
    const prev = this.state.equipped;
    const changed =
      prev.hat !== equipped.hat ||
      prev.face !== equipped.face ||
      prev.neck !== equipped.neck;
    if (!changed) return;
    this.state.equipped = { ...equipped };
    this.triggerHop(0.75);
    this.spawnSparkles(this.state.petX, this.state.petY - 40, 8, '#FFD166');
  }

  public setLabelLang(lang: PetLabelLang): void {
    this.state.labelLang = lang;
  }

  public setStation(station: PetStationId): void {
    const s = this.state;
    s.station = station;
    s.idleTimer = 0;
    s.cursorActive = false;
    s.petOffsetX = 0;
    s.petOffsetY = 0;
    s.petHopVelY = 0;

    if (station === 'bento') {
      s.petY = 238;
      if (s.bentoDone) this.resetBentoStation();
    } else if (station === 'care') {
      s.petY = 305;
      if (s.careDone && s.stickyTeeth) this.resetCareStation(true);
    } else if (station === 'bath') {
      s.petY = 315;
      if (s.bathDone) this.resetBathStation();
    } else {
      s.petY = 325;
    }
    this.triggerHop(0.7);
  }

  public setBathTool(tool: BathToolId): void {
    this.state.bathTool = tool;
    this.state.idleTimer = 0;
  }

  public setCareTool(tool: CareToolId): void {
    this.state.careTool = tool;
    this.state.idleTimer = 0;
  }

  public setPlayTool(tool: PlayToolId, events: PetEngineEvent[] = []): void {
    const s = this.state;
    s.idleTimer = 0;
    if (tool === 'lamp') {
      s.lampDimmed = !s.lampDimmed;
      if (s.lampDimmed) {
        s.playTool = 'petting';
        s.mood = 'sleepy';
        s.moodTimer = 2.4;
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'sleepy' });
      } else {
        s.mood = 'happy';
        s.moodTimer = 1.4;
        s.sleepProgress = Math.max(0, s.sleepProgress * 0.4);
        this.triggerHop(0.8);
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'happy' });
      }
      return;
    }
    s.playTool = tool;
    if (tool === 'ball' && s.lampDimmed) {
      s.lampDimmed = false;
    }
  }

  public resetAllStationsForNewCycle(): void {
    const s = this.state;
    s.careHearts = 0;
    s.completedStationsThisCycle = [];
    s.needs = { bath: true, bento: true, care: true, play: true };
    this.resetBathStation();
    this.resetBentoStation();
    this.resetCareStation(s.stickyTeeth);
    this.resetPlayStation();
  }

  public resetBathStation(): void {
    const s = this.state;
    s.dirtSpots = [
      { id: this.nextId++, kind: 'mud', ox: -48, oy: 18, radius: 22, rotation: 0.2, progress: 0 },
      { id: this.nextId++, kind: 'mud', ox: 52, oy: 26, radius: 24, rotation: -0.3, progress: 0 },
      { id: this.nextId++, kind: 'mud', ox: -14, oy: 56, radius: 20, rotation: 0.4, progress: 0 },
      { id: this.nextId++, kind: 'leaf', ox: -38, oy: -66, radius: 22, rotation: -0.5, progress: 0 },
      { id: this.nextId++, kind: 'twig', ox: 44, oy: -58, radius: 22, rotation: 0.6, progress: 0 },
    ];
    s.wetness = 0;
    s.soapBubbles = [];
    s.fluffiness = 0;
    s.bathHasBeenSoaped = false;
    s.bathDone = false;
    s.bathTool = 'hand';
    s.needs.bath = true;
  }

  public resetBentoStation(): void {
    const s = this.state;
    s.bentoSlots = [null, null, null, null];
    s.bentoPhase = 'packing';
    s.bentoHadSweet = false;
    s.bentoDone = false;
    s.needs.bento = true;

    const pet = getPetSpec(s.petId);
    const fav = getFoodSpec(pet.favoriteFoodId);
    const prod = HEALTHY_PRODUCE_IDS[Math.floor(this.rand() * HEALTHY_PRODUCE_IDS.length)];
    const secondId =
      fav.id === prod
        ? HEALTHY_PROTEIN_IDS[Math.floor(this.rand() * HEALTHY_PROTEIN_IDS.length)]
        : prod;
    const countA = 1 + Math.floor(this.rand() * 2); // 1 or 2
    const countB = countA === 2 ? 1 : 2; // total 3 requested healthy bites!
    const request: BentoRequestItem[] = [
      { foodId: fav.id, targetCount: countA, currentCount: 0 },
      { foodId: secondId, targetCount: countB, currentCount: 0 },
    ];
    // Ensure a balanced main item is also easy to add
    if (request.every((r) => getFoodSpec(r.foodId).category !== 'main')) {
      const mainId = HEALTHY_MAIN_IDS[Math.floor(this.rand() * HEALTHY_MAIN_IDS.length)];
      request.push({ foodId: mainId, targetCount: 1, currentCount: 0 });
    }
    s.bentoRequest = request;
  }

  public resetCareStation(extraSticky = false): void {
    const s = this.state;
    const bugOffsets: Array<[number, number]> = [
      [-46, 26],
      [-22, 34],
      [4, 28],
      [28, 34],
      [48, 25],
    ];
    const bugCount = extraSticky ? 5 : 4;
    const bugs: ToothBug[] = [];
    for (let i = 0; i < bugCount; i++) {
      const [ox, oy] = bugOffsets[i];
      bugs.push({
        id: this.nextId++,
        ox,
        oy,
        color: BUG_COLORS[i % BUG_COLORS.length],
        phase: i * 1.3,
        progress: 0,
      });
    }
    const smudges: CheekSmudge[] = [
      { id: this.nextId++, ox: -68, oy: -4, radius: 18, progress: 0 },
      { id: this.nextId++, ox: 70, oy: 2, radius: 17, progress: 0 },
    ];
    s.toothBugs = bugs;
    s.cheekSmudges = smudges;
    s.ouchieHealed = false;
    s.heartChecked = false;
    s.careDone = false;
    s.careTool = 'toothbrush';
    s.needs.care = true;
  }

  public resetPlayStation(): void {
    const s = this.state;
    s.lampDimmed = false;
    s.sleepProgress = 0;
    s.playProgress = 0;
    s.playDone = false;
    s.playBall.active = false;
    s.needs.play = true;
  }

  /**
   * Returns the recommended next tool for the active station so young children
   * get gentle visual guidance (glowing tool + idle hand cue) without any forced lock!
   */
  public getSuggestedTool(): BathToolId | CareToolId | PlayToolId | null {
    const s = this.state;
    if (s.station === 'bath') {
      if (s.bathDone) return 'brush';
      const hasDirt = s.dirtSpots.some((d) => d.progress < 1);
      if (hasDirt) return 'hand';
      if (!s.bathHasBeenSoaped && s.wetness < 0.55) return 'shower';
      if (!s.bathHasBeenSoaped || (s.soapBubbles.length < 6 && s.fluffiness < 0.2 && !s.bathHasBeenSoaped)) {
        return 'soap';
      }
      if (s.soapBubbles.length > 0) return 'shower';
      if (s.wetness > 0.35) return 'towel';
      if (s.fluffiness < 0.85) return 'dryer';
      return 'brush';
    }
    if (s.station === 'care') {
      if (s.toothBugs.some((b) => b.progress < 1)) return 'toothbrush';
      if (s.cheekSmudges.some((m) => m.progress < 1)) return 'cloth';
      if (!s.ouchieHealed) return 'bandaid';
      if (!s.heartChecked) return 'stethoscope';
      return 'toothbrush';
    }
    if (s.station === 'play') {
      if (s.lampDimmed) return 'petting';
      return s.playTool;
    }
    return null;
  }

  /**
   * Adds a food item into the Bento Box (via drag-drop or 1-tap!).
   * Returns true if placed successfully.
   */
  public addFoodToBento(foodId: string, events: PetEngineEvent[] = []): boolean {
    const s = this.state;
    if (s.station !== 'bento' || s.bentoPhase !== 'packing') return false;
    const spec = PET_PALS_FOODS.find((f) => f.id === foodId);
    if (!spec) return false;

    // Pick preferred slot by category, else first empty slot
    const preferredIdx =
      spec.category === 'main'
        ? 0
        : spec.category === 'protein'
          ? 1
          : spec.category === 'produce'
            ? 2
            : spec.category === 'drink'
              ? 3
              : -1;

    let slotIdx = -1;
    if (preferredIdx >= 0 && s.bentoSlots[preferredIdx] === null) {
      slotIdx = preferredIdx;
    } else {
      slotIdx = s.bentoSlots.findIndex((slot) => slot === null);
    }
    if (slotIdx < 0) return false;

    s.bentoSlots[slotIdx] = {
      slotIndex: slotIdx,
      foodId: spec.id,
      eaten: false,
    };
    s.idleTimer = 0;

    if (spec.category === 'sweet') {
      s.bentoHadSweet = true;
    }

    // Track counting progress toward pet's healthy thought-bubble request
    for (const req of s.bentoRequest) {
      if (req.foodId === spec.id && req.currentCount < req.targetCount) {
        req.currentCount++;
        break;
      }
    }

    this.triggerHop(0.65);
    s.mood = 'excited';
    s.moodTimer = 0.9;
    this.spawnSparkles(260 + slotIdx * 92, 465, 8, spec.accent);
    events.push({ type: 'slot_snap', foodId: spec.id });

    const filledCount = s.bentoSlots.filter((slot) => slot !== null).length;
    const allReqMet = s.bentoRequest.every((r) => r.currentCount >= r.targetCount);
    if (filledCount >= 4 || (filledCount >= 3 && allReqMet)) {
      s.bentoPhase = 'feeding';
      s.mood = 'excited';
      s.moodTimer = 1.6;
      events.push({ type: 'pet_voice', petId: s.petId, mood: 'happy' });
    }
    return true;
  }

  public removeBentoSlot(slotIndex: number): boolean {
    const s = this.state;
    if (s.bentoPhase !== 'packing') return false;
    const item = s.bentoSlots[slotIndex];
    if (!item) return false;
    s.bentoSlots[slotIndex] = null;
    for (const req of s.bentoRequest) {
      if (req.foodId === item.foodId && req.currentCount > 0) {
        req.currentCount--;
        break;
      }
    }
    s.bentoHadSweet = s.bentoSlots.some(
      (sl) => sl !== null && getFoodSpec(sl.foodId).category === 'sweet'
    );
    return true;
  }

  /**
   * Feeds the next packed bite from the Bento Box to the pet!
   */
  public feedNextBentoBite(events: PetEngineEvent[] = []): boolean {
    const s = this.state;
    if (s.station !== 'bento') return false;
    const nextSlot = s.bentoSlots.find((sl) => sl !== null && !sl.eaten);
    if (!nextSlot) return false;

    if (s.bentoPhase === 'packing') {
      s.bentoPhase = 'feeding';
    }
    nextSlot.eaten = true;
    s.idleTimer = 0;
    s.chewTimer = 1.05;
    s.mood = 'chewing';
    s.moodTimer = 1.25;
    this.triggerHop(0.85);

    const food = getFoodSpec(nextSlot.foodId);
    for (let i = 0; i < 8; i++) {
      this.state.particles.push({
        x: s.petX + (this.rand() - 0.5) * 32,
        y: s.petY + 12,
        vx: (this.rand() - 0.5) * 140,
        vy: -50 - this.rand() * 90,
        radius: 4 + this.rand() * 3.5,
        color: i % 2 === 0 ? food.color : food.accent,
        shape: 'crumb',
        life: 0.75,
        maxLife: 0.75,
        rotation: this.rand() * 6,
        vRot: (this.rand() - 0.5) * 8,
      });
    }
    this.spawnHearts(s.petX, s.petY - 64, 3);
    events.push({ type: 'munch' });
    events.push({ type: 'pet_voice', petId: s.petId, mood: 'yum' });

    const remaining = s.bentoSlots.filter((sl) => sl !== null && !sl.eaten).length;
    if (remaining === 0) {
      s.bentoPhase = 'full';
      s.bentoDone = true;
      s.needs.bento = false;
      this.spawnSparkles(s.petX, s.petY - 40, 16, '#FFD166');

      if (s.bentoHadSweet) {
        // Playful educational cause-and-effect: sweet treats -> brush teeth!
        s.stickyTeeth = true;
        s.needs.care = true;
        if (s.careDone) {
          this.resetCareStation(true);
        }
        events.push({ type: 'sticky_teeth' });
      }
      this.completeStation('bento', events);
    }
    return true;
  }

  public handlePointerDown(x: number, y: number, events: PetEngineEvent[] = []): void {
    const s = this.state;
    s.cursorX = x;
    s.cursorY = y;
    s.cursorActive = true;
    s.idleTimer = 0;

    // First: popping floating bubbles always works with 1 tap!
    if (this.tryPopFloatingBubble(x, y, events)) {
      return;
    }

    if (s.station === 'bento') {
      // Tap pet or bento area while ready -> feed next bite!
      const hasFood = s.bentoSlots.some((sl) => sl !== null && !sl.eaten);
      if (hasFood && (s.bentoPhase === 'feeding' || y < 350)) {
        this.feedNextBentoBite(events);
        return;
      }
      if (this.isOnPet(x, y, 120)) {
        this.boopPet(events);
      }
      return;
    }

    if (s.station === 'play') {
      if (s.playTool === 'ball') {
        this.launchPlayBall(x, y, events);
        return;
      }
      if (s.playTool === 'bubbles') {
        this.spawnFloatingBubble(x, y, events);
        this.incrementPlayProgress(0.14, events);
        return;
      }
      if (s.playTool === 'petting') {
        this.applyPettingAt(x, y, 0.2, events);
        return;
      }
    }

    // Bath & Care tools support both tap AND scrub!
    this.applyActiveToolAt(x, y, 0.42, events);
  }

  public handlePointerMove(
    x: number,
    y: number,
    isDown: boolean,
    events: PetEngineEvent[] = []
  ): void {
    const s = this.state;
    const dist = Math.hypot(x - s.cursorX, y - s.cursorY);
    s.cursorX = x;
    s.cursorY = y;
    s.cursorActive = isDown;
    if (!isDown) return;

    s.idleTimer = 0;
    if (dist < 4) return;

    const scrubPower = clamp(dist / 68, 0.08, 0.36);

    if (s.station === 'play') {
      if (s.playTool === 'bubbles' && dist > 18) {
        this.spawnFloatingBubble(x, y, events);
        this.incrementPlayProgress(0.06, events);
      } else if (s.playTool === 'petting') {
        this.applyPettingAt(x, y, scrubPower * 0.45, events);
      }
      return;
    }

    if (s.station === 'bath' || s.station === 'care') {
      this.applyActiveToolAt(x, y, scrubPower, events);
    }
  }

  public handlePointerUp(): void {
    this.state.cursorActive = false;
  }

  private tryPopFloatingBubble(x: number, y: number, events: PetEngineEvent[]): boolean {
    const s = this.state;
    for (let i = s.floatingBubbles.length - 1; i >= 0; i--) {
      const b = s.floatingBubbles[i];
      if (Math.hypot(b.x - x, b.y - y) <= b.radius + 22) {
        s.floatingBubbles.splice(i, 1);
        this.spawnSparkles(b.x, b.y, 6, `hsl(${b.hue}, 88%, 74%)`);
        events.push({ type: 'bubble_pop' });
        if (s.station === 'play') {
          this.incrementPlayProgress(0.12, events);
          this.triggerHop(0.75);
        }
        return true;
      }
    }
    return false;
  }

  private isOnPet(x: number, y: number, radius = 128): boolean {
    return Math.hypot(x - (this.state.petX + this.state.petOffsetX), y - (this.state.petY + this.state.petOffsetY)) <= radius;
  }

  private boopPet(events: PetEngineEvent[]): void {
    const s = this.state;
    this.triggerHop(1.0);
    s.mood = 'giggle';
    s.moodTimer = 1.1;
    this.spawnHearts(s.petX, s.petY - 68, 3);
    events.push({ type: 'pet_voice', petId: s.petId, mood: 'giggle' });
  }

  private applyActiveToolAt(
    x: number,
    y: number,
    power: number,
    events: PetEngineEvent[]
  ): void {
    const s = this.state;
    if (s.station === 'bath') {
      this.applyBathTool(x, y, power, events);
    } else if (s.station === 'care') {
      this.applyCareTool(x, y, power, events);
    }
  }

  private applyBathTool(
    x: number,
    y: number,
    power: number,
    events: PetEngineEvent[]
  ): void {
    const s = this.state;
    const onPet = this.isOnPet(x, y, 145);
    const tool = s.bathTool;

    if (tool === 'hand') {
      let cleanedAny = false;
      for (const spot of s.dirtSpots) {
        if (spot.progress >= 1) continue;
        const sx = s.petX + spot.ox;
        const sy = s.petY + spot.oy;
        if (Math.hypot(x - sx, y - sy) <= spot.radius + 46) {
          spot.progress = Math.min(1, spot.progress + power * 1.45);
          cleanedAny = true;
          if (spot.progress >= 1) {
            this.spawnSparkles(sx, sy, 8, '#FFD166');
            this.triggerHop(0.65);
          }
        }
      }
      if (cleanedAny) {
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.16;
          events.push({ type: 'bubble_pop' });
        }
      } else if (onPet) {
        this.boopPet(events);
      }
      return;
    }

    if (tool === 'shower') {
      if (!onPet) return;
      // Shower splashes water, helps loosen remaining dirt, wets fur, AND rinses foam!
      for (let i = 0; i < 4; i++) {
        s.particles.push({
          x: x + (this.rand() - 0.5) * 44,
          y: y - 16 + (this.rand() - 0.5) * 20,
          vx: (this.rand() - 0.5) * 65,
          vy: 140 + this.rand() * 110,
          radius: 4.5 + this.rand() * 2.5,
          color: '#7DD3FC',
          shape: 'droplet',
          life: 0.45,
          maxLife: 0.45,
          rotation: 0,
          vRot: 0,
        });
      }
      for (const spot of s.dirtSpots) {
        if (spot.progress < 1 && Math.hypot(x - (s.petX + spot.ox), y - (s.petY + spot.oy)) < 68) {
          spot.progress = Math.min(1, spot.progress + power * 0.75);
        }
      }

      if (s.soapBubbles.length > 0) {
        // Rinse off nearby foam bubbles into poppable floating bubbles!
        let rinsed = 0;
        for (let i = s.soapBubbles.length - 1; i >= 0; i--) {
          const fb = s.soapBubbles[i];
          if (Math.hypot(x - (s.petX + fb.ox), y - (s.petY + fb.oy)) <= fb.radius + 64) {
            s.soapBubbles.splice(i, 1);
            rinsed++;
            if (s.floatingBubbles.length < 14 && this.rand() < 0.45) {
              s.floatingBubbles.push({
                id: this.nextId++,
                x: s.petX + fb.ox,
                y: s.petY + fb.oy,
                vx: (this.rand() - 0.5) * 55,
                vy: -55 - this.rand() * 45,
                radius: 14 + this.rand() * 10,
                hue: 185 + this.rand() * 130,
                age: 0,
              });
            }
          }
        }
        if (rinsed > 0) {
          s.mood = 'giggle';
          s.moodTimer = 0.7;
        }
      }
      s.wetness = Math.min(1, s.wetness + power * 0.35);
      s.fluffiness = Math.max(0, s.fluffiness - power * 0.15);
      if (s.sfxCooldown <= 0) {
        s.sfxCooldown = 0.18;
        events.push({ type: 'water_splash' });
      }
      return;
    }

    if (tool === 'soap') {
      if (!onPet) return;
      const ox = clamp(x - s.petX, -88, 88);
      const oy = clamp(y - s.petY, -82, 74);
      if (s.soapBubbles.length < 22) {
        s.soapBubbles.push({
          id: this.nextId++,
          ox: ox + (this.rand() - 0.5) * 18,
          oy: oy + (this.rand() - 0.5) * 18,
          radius: 13 + this.rand() * 11,
          phase: this.rand() * Math.PI * 2,
        });
      }
      if (s.soapBubbles.length >= 6) {
        s.bathHasBeenSoaped = true;
      }
      // Easter egg: soap bubbles near the pet's nose trigger an adorable sneeze!
      const noseDist = Math.hypot(x - s.petX, y - (s.petY - 22));
      if (noseDist < 36 && s.sneezeCooldown <= 0) {
        s.sneezeCooldown = 5.5;
        s.mood = 'sneeze';
        s.moodTimer = 1.1;
        this.triggerHop(1.05);
        for (let i = 0; i < 3; i++) {
          if (s.floatingBubbles.length < 16) {
            s.floatingBubbles.push({
              id: this.nextId++,
              x: s.petX + (this.rand() - 0.5) * 40,
              y: s.petY - 30,
              vx: (this.rand() - 0.5) * 120,
              vy: -75 - this.rand() * 55,
              radius: 15 + this.rand() * 8,
              hue: 190 + this.rand() * 140,
              age: 0,
            });
          }
        }
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'sneeze' });
      } else {
        s.mood = 'giggle';
        s.moodTimer = 0.7;
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.16;
          events.push({ type: 'soap_squish' });
        }
      }
      return;
    }

    if (tool === 'towel' || tool === 'dryer' || tool === 'brush') {
      if (!onPet) return;
      // Gently clear any remaining stray bubbles if child skips straight to drying
      if (s.soapBubbles.length > 0 && s.soapBubbles.length <= 4) {
        s.soapBubbles.pop();
      }
      if (tool === 'towel') {
        s.wetness = Math.max(0, s.wetness - power * 0.55);
        s.fluffiness = Math.min(1, s.fluffiness + power * 0.25);
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.2;
          events.push({ type: 'brush_scrub' });
        }
      } else if (tool === 'dryer') {
        s.wetness = Math.max(0, s.wetness - power * 0.75);
        s.fluffiness = Math.min(1, s.fluffiness + power * 0.55);
        this.spawnSparkles(x, y, 2, '#FFF3B0');
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.22;
          events.push({ type: 'hairdryer_puff' });
        }
      } else {
        // Brush finishes with glossy sparkles!
        s.wetness = Math.max(0, s.wetness - power * 0.25);
        s.fluffiness = Math.min(1, s.fluffiness + power * 0.45);
        this.spawnSparkles(x, y, 3, '#FFD166');
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.18;
          events.push({ type: 'brush_scrub' });
        }
      }
      s.mood = s.fluffiness >= 0.85 ? 'sparkle' : 'happy';
      s.moodTimer = 0.9;

      const allDirtClean = s.dirtSpots.every((d) => d.progress >= 1);
      if (
        !s.bathDone &&
        allDirtClean &&
        s.bathHasBeenSoaped &&
        s.soapBubbles.length === 0 &&
        s.wetness <= 0.12 &&
        s.fluffiness >= 0.82
      ) {
        s.bathDone = true;
        s.needs.bath = false;
        s.fluffiness = 1;
        s.wetness = 0;
        s.mood = 'sparkle';
        s.moodTimer = 2.0;
        this.triggerHop(1.25);
        this.spawnSparkles(s.petX, s.petY - 30, 18, '#FFD166');
        this.spawnHearts(s.petX, s.petY - 75, 4);
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'happy' });
        this.completeStation('bath', events);
      }
    }
  }

  private applyCareTool(
    x: number,
    y: number,
    power: number,
    events: PetEngineEvent[]
  ): void {
    const s = this.state;
    const tool = s.careTool;

    if (tool === 'toothbrush') {
      let scrubbed = false;
      for (const bug of s.toothBugs) {
        if (bug.progress >= 1) continue;
        const bx = s.petX + bug.ox;
        const by = s.petY + bug.oy;
        if (Math.hypot(x - bx, y - by) <= 52) {
          bug.progress = Math.min(1, bug.progress + power * 1.15);
          scrubbed = true;
          this.spawnSparkles(bx, by, 2, '#90E0EF');
          if (bug.progress >= 1) {
            this.spawnSparkles(bx, by, 7, '#FFFFFF');
          }
        }
      }
      if (scrubbed) {
        s.mood = 'giggle';
        s.moodTimer = 0.8;
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.16;
          events.push({ type: 'brush_scrub' });
        }
      }
    } else if (tool === 'cloth') {
      let wiped = false;
      for (const sm of s.cheekSmudges) {
        if (sm.progress >= 1) continue;
        const sx = s.petX + sm.ox;
        const sy = s.petY + sm.oy;
        if (Math.hypot(x - sx, y - sy) <= sm.radius + 48) {
          sm.progress = Math.min(1, sm.progress + power * 1.25);
          wiped = true;
          if (sm.progress >= 1) {
            this.spawnSparkles(sx, sy, 6, '#FFB3C6');
          }
        }
      }
      if (wiped) {
        s.mood = 'happy';
        s.moodTimer = 0.8;
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.18;
          events.push({ type: 'soap_squish' });
        }
      }
    } else if (tool === 'bandaid') {
      const ox = s.petX + 66;
      const oy = s.petY - 46;
      if (!s.ouchieHealed && Math.hypot(x - ox, y - oy) <= 78) {
        s.ouchieHealed = true;
        s.mood = 'sparkle';
        s.moodTimer = 1.2;
        this.triggerHop(0.9);
        this.spawnHearts(ox, oy - 16, 4);
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'happy' });
      }
    } else if (tool === 'stethoscope') {
      const cx = s.petX;
      const cy = s.petY + 95;
      if (Math.hypot(x - cx, y - cy) <= 95) {
        if (!s.heartChecked) {
          s.heartChecked = true;
          this.triggerHop(0.85);
        }
        s.mood = 'giggle';
        s.moodTimer = 1.0;
        this.spawnHearts(cx, cy - 20, 3);
        if (s.sfxCooldown <= 0) {
          s.sfxCooldown = 0.55;
          events.push({ type: 'heartbeat' });
        }
      }
    }

    const teethClean = s.toothBugs.every((b) => b.progress >= 1);
    if (teethClean && s.stickyTeeth) {
      s.stickyTeeth = false;
    }
    const cheeksClean = s.cheekSmudges.every((m) => m.progress >= 1);
    if (!s.careDone && teethClean && cheeksClean && s.ouchieHealed) {
      s.careDone = true;
      s.needs.care = false;
      s.mood = 'sparkle';
      s.moodTimer = 2.0;
      this.triggerHop(1.2);
      this.spawnSparkles(s.petX, s.petY, 18, '#90E0EF');
      this.spawnHearts(s.petX, s.petY - 80, 5);
      events.push({ type: 'pet_voice', petId: s.petId, mood: 'happy' });
      this.completeStation('care', events);
    }
  }

  private launchPlayBall(x: number, y: number, events: PetEngineEvent[]): void {
    const s = this.state;
    const ball = s.playBall;
    ball.active = true;
    ball.x = clamp(x, 80, s.stageWidth - 80);
    ball.y = clamp(y, 90, s.stageHeight - 110);
    ball.vx = (s.petX - ball.x) * 1.45 + (this.rand() - 0.5) * 180;
    ball.vy = -340 - this.rand() * 110;
    const palette = ['#FF758F', '#FFD166', '#62C2DC', '#74C69D', '#B388EB'];
    ball.color = palette[Math.floor(this.rand() * palette.length)];
    s.mood = 'excited';
    s.moodTimer = 1.1;
    this.triggerHop(0.95);
    this.incrementPlayProgress(0.24, events);
    events.push({ type: 'pet_voice', petId: s.petId, mood: 'giggle' });
  }

  private spawnFloatingBubble(x: number, y: number, events: PetEngineEvent[]): void {
    const s = this.state;
    if (s.floatingBubbles.length < 18) {
      s.floatingBubbles.push({
        id: this.nextId++,
        x,
        y,
        vx: (this.rand() - 0.5) * 65,
        vy: -55 - this.rand() * 45,
        radius: 16 + this.rand() * 14,
        hue: (s.elapsed * 90 + this.rand() * 140) % 360,
        age: 0,
      });
    }
    if (s.sfxCooldown <= 0) {
      s.sfxCooldown = 0.14;
      events.push({ type: 'soap_squish' });
    }
  }

  private applyPettingAt(
    x: number,
    y: number,
    amount: number,
    events: PetEngineEvent[]
  ): void {
    const s = this.state;
    if (!this.isOnPet(x, y, 145)) return;

    if (s.lampDimmed) {
      s.sleepProgress = Math.min(1, s.sleepProgress + amount * 0.72);
      s.mood = s.sleepProgress >= 0.85 ? 'sleeping' : 'sleepy';
      s.moodTimer = 2.0;
      if (this.rand() < 0.35) {
        s.particles.push({
          x: s.petX + 38,
          y: s.petY - 68,
          vx: 16,
          vy: -36,
          radius: 12,
          color: '#A5B4FC',
          shape: 'zzz',
          life: 1.4,
          maxLife: 1.4,
          rotation: 0,
          vRot: 0,
        });
      }
      if (s.sfxCooldown <= 0) {
        s.sfxCooldown = 0.65;
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'sleepy' });
      }
      if (s.sleepProgress >= 0.95) {
        this.incrementPlayProgress(0.45, events);
      }
    } else {
      s.mood = 'giggle';
      s.moodTimer = 1.0;
      this.spawnHearts(x, y - 16, 1);
      this.incrementPlayProgress(amount * 0.55, events);
      if (s.sfxCooldown <= 0) {
        s.sfxCooldown = 0.45;
        events.push({ type: 'pet_voice', petId: s.petId, mood: 'giggle' });
      }
    }
  }

  private incrementPlayProgress(delta: number, events: PetEngineEvent[]): void {
    const s = this.state;
    s.playProgress = Math.min(1, s.playProgress + delta);
    if (!s.playDone && s.playProgress >= 1) {
      s.playDone = true;
      s.needs.play = false;
      this.spawnSparkles(s.petX, s.petY - 40, 16, '#FF8FAB');
      this.spawnHearts(s.petX, s.petY - 75, 4);
      this.completeStation('play', events);
    }
  }

  private completeStation(station: PetStationId, events: PetEngineEvent[]): void {
    const s = this.state;
    if (!s.completedStationsThisCycle.includes(station)) {
      s.completedStationsThisCycle.push(station);
      s.careHearts = Math.min(3, s.careHearts + 1);
    }
    events.push({ type: 'station_complete', station, careHearts: s.careHearts });

    if (s.careHearts >= 3) {
      this.spawnConfetti(s.petX, s.petY - 40, 28);
      events.push({ type: 'care_cycle_complete', petId: s.petId });
    }
  }

  public startFreshCycleAfterCelebration(): void {
    this.resetAllStationsForNewCycle();
    this.triggerHop(1.1);
  }

  public step(dt: number, events: PetEngineEvent[] = []): PetEngineEvent[] {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const s = this.state;

    s.elapsed += safeDt;
    s.idleTimer += safeDt;
    s.sneezeCooldown = Math.max(0, s.sneezeCooldown - safeDt);
    s.sfxCooldown = Math.max(0, s.sfxCooldown - safeDt);
    s.chewTimer = Math.max(0, s.chewTimer - safeDt);

    if (s.moodTimer > 0) {
      s.moodTimer = Math.max(0, s.moodTimer - safeDt);
      if (s.moodTimer === 0 && !s.lampDimmed) {
        s.mood = 'happy';
      }
    }

    // Natural eye blink
    s.blinkTimer -= safeDt;
    if (s.blinkTimer <= 0) {
      if (s.isBlinking) {
        s.isBlinking = false;
        s.blinkTimer = 2.4 + this.rand() * 2.4;
      } else {
        s.isBlinking = true;
        s.blinkTimer = 0.14;
      }
    }

    // Springy hop & squash-and-stretch physics
    if (s.petOffsetY < 0 || s.petHopVelY !== 0) {
      s.petHopVelY += 980 * safeDt;
      s.petOffsetY += s.petHopVelY * safeDt;
      if (s.petOffsetY >= 0) {
        s.petOffsetY = 0;
        s.petHopVelY = 0;
        s.petScaleX = 1.14;
        s.petScaleY = 0.88;
      }
    }
    s.petScaleX += (1 - s.petScaleX) * Math.min(1, safeDt * 12);
    s.petScaleY += (1 - s.petScaleY) * Math.min(1, safeDt * 12);

    // Play ball physics & eager pet chase!
    if (s.station === 'play' && s.playBall.active) {
      const ball = s.playBall;
      ball.vy += 680 * safeDt;
      ball.x += ball.vx * safeDt;
      ball.y += ball.vy * safeDt;
      ball.rotation += ball.vx * 0.012 * safeDt;

      if (ball.x < ball.radius + 36) {
        ball.x = ball.radius + 36;
        ball.vx = Math.abs(ball.vx) * 0.82;
      } else if (ball.x > s.stageWidth - ball.radius - 36) {
        ball.x = s.stageWidth - ball.radius - 36;
        ball.vx = -Math.abs(ball.vx) * 0.82;
      }
      const floorY = s.stageHeight - 94;
      if (ball.y > floorY) {
        ball.y = floorY;
        ball.vy = -Math.abs(ball.vy) * 0.72;
        ball.vx *= 0.92;
        if (Math.abs(ball.vy) < 40) ball.vy = 0;
      }

      // Pet scoots gently toward the ball and boops it!
      const targetOffX = clamp(ball.x - s.petX, -150, 150);
      s.petOffsetX += (targetOffX - s.petOffsetX) * Math.min(1, safeDt * 4.5);

      const petDist = Math.hypot(
        ball.x - (s.petX + s.petOffsetX),
        ball.y - (s.petY + s.petOffsetY - 12)
      );
      if (petDist < 92 && ball.vy > -30) {
        ball.vy = -370;
        ball.vx = (ball.x >= s.petX + s.petOffsetX ? 1 : -1) * (150 + this.rand() * 140);
        this.triggerHop(0.95);
        this.spawnSparkles(ball.x, ball.y, 6, '#FFD166');
        events.push({ type: 'bubble_pop' });
      }
    } else {
      s.petOffsetX += (0 - s.petOffsetX) * Math.min(1, safeDt * 6);
    }

    // Floating bubbles drift upward
    for (let i = s.floatingBubbles.length - 1; i >= 0; i--) {
      const b = s.floatingBubbles[i];
      b.age += safeDt;
      b.x += (b.vx + Math.sin(b.age * 3.5 + b.id) * 18) * safeDt;
      b.y += b.vy * safeDt;
      if (b.y < -40 || b.age > 9) {
        s.floatingBubbles.splice(i, 1);
      }
    }

    // Sleepy ambient Zzz when sleeping
    if (s.station === 'play' && s.lampDimmed && s.sleepProgress >= 0.85 && Math.floor(s.elapsed * 2) !== Math.floor((s.elapsed - safeDt) * 2)) {
      s.particles.push({
        x: s.petX + 42,
        y: s.petY - 72,
        vx: 14,
        vy: -32,
        radius: 13,
        color: '#C4B5FD',
        shape: 'zzz',
        life: 1.6,
        maxLife: 1.6,
        rotation: 0,
        vRot: 0,
      });
    }

    // Update particles
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.life -= safeDt;
      if (pt.life <= 0) {
        s.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * safeDt;
      pt.y += pt.vy * safeDt;
      pt.rotation += pt.vRot * safeDt;
      if (pt.shape === 'crumb' || pt.shape === 'confetti') {
        pt.vy += 260 * safeDt;
      } else if (pt.shape === 'droplet') {
        pt.vy += 320 * safeDt;
      }
    }

    return events;
  }

  private triggerHop(strength = 1): void {
    const s = this.state;
    s.petHopVelY = -310 * strength;
    s.petScaleX = 0.88;
    s.petScaleY = 1.15;
  }

  private spawnSparkles(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, count) + this.rand() * 0.5;
      const spd = 45 + this.rand() * 95;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        radius: 5 + this.rand() * 5,
        color,
        shape: 'star',
        life: 0.65 + this.rand() * 0.3,
        maxLife: 0.95,
        rotation: this.rand() * 6,
        vRot: (this.rand() - 0.5) * 6,
      });
    }
  }

  private spawnHearts(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.state.particles.push({
        x: x + (this.rand() - 0.5) * 64,
        y: y + (this.rand() - 0.5) * 20,
        vx: (this.rand() - 0.5) * 32,
        vy: -55 - this.rand() * 45,
        radius: 8 + this.rand() * 5,
        color: i % 2 === 0 ? '#FF758F' : '#FFB3C6',
        shape: 'heart',
        life: 0.95 + this.rand() * 0.35,
        maxLife: 1.3,
        rotation: (this.rand() - 0.5) * 0.3,
        vRot: 0,
      });
    }
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = ['#FF758F', '#FFD166', '#52B788', '#62C2DC', '#B388EB', '#F4A261'];
    for (let i = 0; i < count; i++) {
      const angle = this.rand() * Math.PI * 2;
      const spd = 90 + this.rand() * 210;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 160,
        radius: 6 + this.rand() * 4,
        color: colors[i % colors.length],
        shape: 'confetti',
        life: 1.3 + this.rand() * 0.6,
        maxLife: 1.9,
        rotation: this.rand() * 6,
        vRot: (this.rand() - 0.5) * 10,
      });
    }
  }
}

import {
  AUTO_HINT_IDLE_SECONDS,
  FALLING_COLS,
  FALLING_ROWS,
  FALLING_SHAPES,
  FEVER_DURATION_SECONDS,
  JELLY_PALETTES,
  LINES_PER_SPEED_LEVEL,
  PLACEMENT_COLS,
  PLACEMENT_ROWS,
  PLACEMENT_SHAPES,
  SNOW_SLOW_DURATION_SECONDS,
  SPEED_PRESET_CONFIG,
  cellsSignature,
  computeStarsForScore,
  getShapeBounds,
  normalizeCells,
  rotateCellsCW,
} from './pieces';
import type {
  ActiveFallingPiece,
  ActiveHint,
  BoardCell,
  CellCoord,
  ClearBeam,
  FallingAssistAnim,
  FallingHint,
  FloatingBanner,
  FlyingPlacementAssist,
  JellyBlocksConfig,
  JellyBlocksEvents,
  JellyBlocksMode,
  JellyColorId,
  JellyParticle,
  JellyRunSummary,
  NextFallingPreview,
  PlacementHint,
  ShapeTemplate,
  SpecialBlockKind,
  SpeedPreset,
  TimerPreset,
  TrayPiece,
} from './types';

const LOCK_DELAY_SECONDS = 0.65;
const MAX_LOCK_RESETS = 6;

export class JellyBlocksEngine {
  readonly mode: JellyBlocksMode;
  readonly rows: number;
  readonly cols: number;
  readonly speedPreset: SpeedPreset;
  readonly timerPreset: TimerPreset;
  private readonly random: () => number;
  private readonly events: JellyBlocksEvents;

  grid: Array<Array<BoardCell | null>>;
  score = 0;
  linesCleared = 0;
  combo = 0;
  bestCombo = 0;
  speedLevel = 1;
  feverCharge = 0; // 0..100
  feverRemaining = 0; // seconds
  snowSlowRemaining = 0; // seconds
  timeRemaining: number; // strict timer for placement mode
  private lastAnnouncedSecond = -1;

  elapsed = 0;
  idleTimer = 0;
  shakeTimer = 0;
  shakeIntensity = 0;
  gameOver = false;
  endedBy: 'top_out' | 'time_up' | null = null;

  // Falling mode state
  activePiece: ActiveFallingPiece | null = null;
  nextPiece: NextFallingPreview | null = null;
  private fallAccum = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private piecesSpawned = 0;
  fallingAssist: FallingAssistAnim | null = null;

  // Placement mode state
  tray: Array<TrayPiece | null> = [null, null, null];
  private nextTrayUid = 1;
  private traySetsSpawned = 0;
  flyingAssist: FlyingPlacementAssist | null = null;

  // Hint state
  activeHint: ActiveHint | null = null;

  // Visual FX queues
  particles: JellyParticle[] = [];
  beams: ClearBeam[] = [];
  banners: FloatingBanner[] = [];

  constructor(config: JellyBlocksConfig, events: JellyBlocksEvents = {}) {
    this.mode = config.mode;
    this.speedPreset = config.speedPreset ?? 'medium';
    this.timerPreset = config.timerPreset ?? 120;
    this.random = config.randomFn ?? Math.random;
    this.events = events;

    this.rows = this.mode === 'falling' ? FALLING_ROWS : PLACEMENT_ROWS;
    this.cols = this.mode === 'falling' ? FALLING_COLS : PLACEMENT_COLS;
    this.timeRemaining = this.mode === 'placement' ? this.timerPreset : 0;

    this.grid = Array.from({ length: this.rows }, () => Array<BoardCell | null>(this.cols).fill(null));

    if (this.mode === 'falling') {
      this.nextPiece = this.generateFallingPreview();
      this.spawnNextFallingPiece();
    } else {
      this.refillTray();
    }
  }

  get isFeverActive(): boolean {
    return this.feverRemaining > 0;
  }

  get isSnowSlowActive(): boolean {
    return this.snowSlowRemaining > 0;
  }

  get starsEarned(): number {
    return computeStarsForScore(this.mode, this.score);
  }

  getSummary(): JellyRunSummary {
    return {
      mode: this.mode,
      score: this.score,
      linesCleared: this.linesCleared,
      starsEarned: this.starsEarned,
      bestCombo: this.bestCombo,
      speedLevel: this.speedLevel,
      endedBy: this.endedBy ?? (this.mode === 'placement' ? 'time_up' : 'top_out'),
    };
  }

  getDropInterval(): number {
    const cfg = SPEED_PRESET_CONFIG[this.speedPreset];
    const base = Math.max(cfg.minInterval, cfg.baseInterval - (this.speedLevel - 1) * cfg.stepDrop);
    let interval = base;
    if (this.snowSlowRemaining > 0) {
      interval *= 1.65;
    } else if (this.feverRemaining > 0) {
      // Slightly kinder during Rainbow Fever so kids enjoy the party
      interval *= 1.15;
    }
    return interval;
  }

  step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    if (clampedDt === 0) return;

    this.elapsed += clampedDt;
    this.updateVisualTimers(clampedDt);

    if (this.gameOver) return;

    if (this.feverRemaining > 0) {
      this.feverRemaining = Math.max(0, this.feverRemaining - clampedDt);
    }
    if (this.snowSlowRemaining > 0) {
      this.snowSlowRemaining = Math.max(0, this.snowSlowRemaining - clampedDt);
    }

    // Idle auto-hint check
    if (!this.fallingAssist && !this.flyingAssist) {
      this.idleTimer += clampedDt;
      if (!this.activeHint && this.idleTimer >= AUTO_HINT_IDLE_SECONDS) {
        const hint = this.computeHint();
        if (hint) {
          this.activeHint = hint;
          this.events.onHintShown?.(true);
        }
      }
    }

    if (this.mode === 'falling') {
      this.stepFallingMode(clampedDt);
    } else {
      this.stepPlacementMode(clampedDt);
    }
  }

  private updateVisualTimers(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (!cell) continue;
        if (cell.spawnBounce > 0) {
          cell.spawnBounce = Math.max(0, cell.spawnBounce - dt * 3.8);
        }
        if (cell.moodJump > 0) {
          cell.moodJump = Math.max(0, cell.moodJump - dt * 2.2);
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'snow' ? 1.5 : 10.5) * dt;
      p.rotation += p.vRot * dt;
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) {
        this.beams.splice(i, 1);
      }
    }

    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life -= dt;
      b.y -= dt * 0.08;
      if (b.life <= 0) {
        this.banners.splice(i, 1);
      }
    }
  }

  // ==================== FALLING MODE ====================

  private stepFallingMode(dt: number): void {
    if (!this.activePiece) return;

    // Smooth auto-assist step animation (when kid taps Hint a 2nd time)
    if (this.fallingAssist) {
      this.fallingAssist.stepTimer -= dt;
      if (this.fallingAssist.stepTimer <= 0) {
        this.fallingAssist.stepTimer = 0.055;
        const piece = this.activePiece;
        const target = this.fallingAssist;

        if (cellsSignature(piece.cells) !== cellsSignature(target.targetCells)) {
          piece.cells = target.targetCells.map((p) => ({ ...p }));
          const bounds = getShapeBounds(piece.cells);
          piece.col = Math.max(0, Math.min(this.cols - bounds.cols, piece.col));
          this.events.onRotate?.();
        } else if (piece.col < target.targetCol && this.canOccupy(piece.cells, piece.row, piece.col + 1)) {
          piece.col += 1;
          this.events.onMove?.();
        } else if (piece.col > target.targetCol && this.canOccupy(piece.cells, piece.row, piece.col - 1)) {
          piece.col -= 1;
          this.events.onMove?.();
        } else {
          // Snap cleanly into the validated hint landing spot
          if (this.canOccupy(target.targetCells, target.targetRow, target.targetCol)) {
            piece.cells = target.targetCells.map((p) => ({ ...p }));
            piece.col = target.targetCol;
            piece.row = target.targetRow;
          } else {
            piece.row = this.getFallingGhostRow();
          }
          this.fallingAssist = null;
          this.lockActiveFallingPiece(true);
        }
      }
      return;
    }

    const canFall = this.canOccupy(this.activePiece.cells, this.activePiece.row + 1, this.activePiece.col);
    if (canFall) {
      this.lockTimer = 0;
      this.fallAccum += dt;
      const interval = this.getDropInterval();
      while (this.fallAccum >= interval) {
        this.fallAccum -= interval;
        if (this.canOccupy(this.activePiece.cells, this.activePiece.row + 1, this.activePiece.col)) {
          this.activePiece.row += 1;
        } else {
          break;
        }
      }
    } else {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_SECONDS) {
        this.lockActiveFallingPiece(false);
      }
    }
  }

  canOccupy(cells: readonly CellCoord[], baseRow: number, baseCol: number): boolean {
    for (const cell of cells) {
      const r = baseRow + cell.r;
      const c = baseCol + cell.c;
      if (c < 0 || c >= this.cols || r >= this.rows) return false;
      if (r >= 0 && this.grid[r][c] !== null) return false;
    }
    return true;
  }

  getFallingGhostRow(): number {
    if (!this.activePiece) return 0;
    let r = this.activePiece.row;
    while (this.canOccupy(this.activePiece.cells, r + 1, this.activePiece.col)) {
      r += 1;
    }
    return r;
  }

  moveLeft(): boolean {
    if (this.mode !== 'falling' || this.gameOver || !this.activePiece || this.fallingAssist) return false;
    if (this.canOccupy(this.activePiece.cells, this.activePiece.row, this.activePiece.col - 1)) {
      this.activePiece.col -= 1;
      this.onPlayerInput();
      this.refreshLockDelayOnMove();
      this.events.onMove?.();
      return true;
    }
    return false;
  }

  moveRight(): boolean {
    if (this.mode !== 'falling' || this.gameOver || !this.activePiece || this.fallingAssist) return false;
    if (this.canOccupy(this.activePiece.cells, this.activePiece.row, this.activePiece.col + 1)) {
      this.activePiece.col += 1;
      this.onPlayerInput();
      this.refreshLockDelayOnMove();
      this.events.onMove?.();
      return true;
    }
    return false;
  }

  moveToCol(targetCol: number): boolean {
    if (this.mode !== 'falling' || this.gameOver || !this.activePiece || this.fallingAssist) return false;
    const clamped = Math.max(0, Math.min(this.cols - 1, targetCol));
    let moved = false;
    while (this.activePiece.col < clamped) {
      if (!this.canOccupy(this.activePiece.cells, this.activePiece.row, this.activePiece.col + 1)) break;
      this.activePiece.col += 1;
      moved = true;
    }
    while (this.activePiece.col > clamped) {
      if (!this.canOccupy(this.activePiece.cells, this.activePiece.row, this.activePiece.col - 1)) break;
      this.activePiece.col -= 1;
      moved = true;
    }
    if (moved) {
      this.onPlayerInput();
      this.refreshLockDelayOnMove();
      this.events.onMove?.();
    }
    return moved;
  }

  rotate(): boolean {
    if (this.mode !== 'falling' || this.gameOver || !this.activePiece || this.fallingAssist) return false;
    const rotated = rotateCellsCW(this.activePiece.cells);
    if (cellsSignature(rotated) === cellsSignature(this.activePiece.cells)) {
      // Symmetrical piece (e.g., 1x1 or 2x2): still give cheerful tap feedback
      this.onPlayerInput();
      this.events.onRotate?.();
      return true;
    }

    // Generous kid-friendly wall kicks
    const kicks = [0, -1, 1, -2, 2];
    for (const dc of kicks) {
      if (this.canOccupy(rotated, this.activePiece.row, this.activePiece.col + dc)) {
        this.activePiece.cells = rotated;
        this.activePiece.col += dc;
        this.onPlayerInput();
        this.refreshLockDelayOnMove();
        this.events.onRotate?.();
        return true;
      }
    }
    return false;
  }

  softDrop(): boolean {
    if (this.mode !== 'falling' || this.gameOver || !this.activePiece || this.fallingAssist) return false;
    if (this.canOccupy(this.activePiece.cells, this.activePiece.row + 1, this.activePiece.col)) {
      this.activePiece.row += 1;
      this.fallAccum = 0;
      this.score += 1;
      this.onPlayerInput();
      return true;
    }
    // Already resting on floor: lock immediately for snappy responsiveness
    this.lockActiveFallingPiece(false);
    return true;
  }

  hardDrop(): boolean {
    if (this.mode !== 'falling' || this.gameOver || !this.activePiece || this.fallingAssist) return false;
    const ghostRow = this.getFallingGhostRow();
    const droppedRows = Math.max(0, ghostRow - this.activePiece.row);
    this.activePiece.row = ghostRow;
    this.score += droppedRows * 2;
    this.onPlayerInput();
    this.lockActiveFallingPiece(true);
    return true;
  }

  private refreshLockDelayOnMove(): void {
    if (this.lockTimer > 0 && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  private lockActiveFallingPiece(wasDrop: boolean): void {
    if (!this.activePiece) return;
    const piece = this.activePiece;
    const placedCoords: Array<{ r: number; c: number; special: SpecialBlockKind }> = [];

    for (let i = 0; i < piece.cells.length; i++) {
      const cell = piece.cells[i];
      const r = piece.row + cell.r;
      const c = piece.col + cell.c;
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) {
        continue;
      }
      const sp: SpecialBlockKind = i === piece.specialCellIdx ? piece.special : 'none';
      this.grid[r][c] = {
        colorId: sp === 'star' || sp === 'wildcard' ? 'rainbow' : piece.colorId,
        special: sp,
        faceSeed: (piece.faceSeed + i * 17) % 100,
        spawnBounce: 1,
        moodJump: 0,
      };
      placedCoords.push({ r, c, special: sp });
    }

    this.activeHint = null;
    this.idleTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.fallAccum = 0;

    // Small placement score & gentle plop
    this.score += placedCoords.length * 4;
    this.addFeverCharge(6);
    this.events.onPlace?.();
    if (wasDrop) {
      this.triggerShake(0.1, 2.5);
    }

    // Trigger special block powers
    let specialClearedCount = 0;
    for (const placed of placedCoords) {
      if (placed.special === 'star') {
        specialClearedCount += this.clearRowSpecial(placed.r);
      } else if (placed.special === 'bomb') {
        specialClearedCount += this.clearBombArea(placed.r, placed.c);
      } else if (placed.special === 'snow') {
        this.snowSlowRemaining = SNOW_SLOW_DURATION_SECONDS;
        this.spawnSnowBurst(placed.c + 0.5, placed.r + 0.5);
        this.addBanner(0.5, 0.35, '❄️ SLOW MO!', '#4FC3F7', 1.15);
        this.events.onSnowSlow?.();
      }
    }

    // Check full rows (classic gravity collapse)
    const fullRows: number[] = [];
    for (let r = 0; r < this.rows; r++) {
      if (this.grid[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }

    if (fullRows.length > 0) {
      this.clearFallingRows(fullRows);
    } else if (specialClearedCount > 0) {
      // Collapse floating cells above any cleared rows from Star? Keep Tetris feel: Star clears the row & drops above!
      this.collapseEmptyRowsIfStar();
      this.score += specialClearedCount * 12 * (this.isFeverActive ? 2 : 1);
      this.makeBoardCheer();
    } else {
      this.combo = 0;
    }

    this.spawnNextFallingPiece();
  }

  private clearRowSpecial(row: number): number {
    let cleared = 0;
    for (let c = 0; c < this.cols; c++) {
      const cell = this.grid[row][c];
      if (cell) {
        this.spawnCellPopParticles(row, c, cell.colorId, 5);
        this.grid[row][c] = null;
        cleared++;
      }
    }
    this.beams.push({
      kind: 'row',
      index: row,
      color: '#FFD93D',
      life: 0.45,
      maxLife: 0.45,
    });
    this.addBanner(0.5, (row + 0.5) / this.rows, '⭐ STAR CLEAR!', '#FFB703', 1.2);
    this.linesCleared += 1;
    this.updateFallingSpeedLevel();
    this.events.onLineClear?.(1, Math.max(1, this.combo + 1));
    this.triggerShake(0.18, 4.5);
    return cleared;
  }

  private collapseEmptyRowsIfStar(): void {
    // Only collapse completely empty rows that have filled blocks above them (clean gravity after Star clear)
    let highestNonEmpty = this.rows;
    for (let r = 0; r < this.rows; r++) {
      if (this.grid[r].some((c) => c !== null)) {
        highestNonEmpty = r;
        break;
      }
    }
    for (let r = this.rows - 1; r > highestNonEmpty; r--) {
      if (this.grid[r].every((c) => c === null)) {
        this.grid.splice(r, 1);
        this.grid.unshift(Array<BoardCell | null>(this.cols).fill(null));
        highestNonEmpty += 1;
      }
    }
  }

  private clearBombArea(centerR: number, centerC: number): number {
    let cleared = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = centerR + dr;
        const c = centerC + dc;
        if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) continue;
        const cell = this.grid[r][c];
        if (cell) {
          this.spawnCellPopParticles(r, c, cell.colorId, 6);
          this.grid[r][c] = null;
          cleared++;
        }
      }
    }
    this.beams.push({
      kind: 'bomb',
      index: centerR * 100 + centerC,
      color: '#FF6B8B',
      life: 0.42,
      maxLife: 0.42,
    });
    this.addBanner((centerC + 0.5) / this.cols, Math.max(0.2, (centerR + 0.5) / this.rows), '💥 BOOM!', '#FF595E', 1.25);
    this.events.onBombPop?.();
    this.triggerShake(0.22, 6);
    return cleared;
  }

  private clearFallingRows(fullRows: number[]): void {
    for (const r of fullRows) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        this.spawnCellPopParticles(r, c, cell?.colorId ?? 'lemon', 6);
      }
      this.beams.push({
        kind: 'row',
        index: r,
        color: this.isFeverActive ? '#FF7EB6' : '#52D681',
        life: 0.42,
        maxLife: 0.42,
      });
    }

    // Remove full rows & insert fresh empty rows at top
    const rowSet = new Set(fullRows);
    const remaining = this.grid.filter((_, idx) => !rowSet.has(idx));
    while (remaining.length < this.rows) {
      remaining.unshift(Array<BoardCell | null>(this.cols).fill(null));
    }
    this.grid = remaining;

    this.awardLineClearPoints(fullRows.length, fullRows[0] / this.rows);
    this.updateFallingSpeedLevel();
  }

  private updateFallingSpeedLevel(): void {
    const nextLevel = 1 + Math.floor(this.linesCleared / LINES_PER_SPEED_LEVEL);
    if (nextLevel > this.speedLevel) {
      this.speedLevel = nextLevel;
      this.addBanner(0.5, 0.25, `⚡ SPEED ${this.speedLevel}!`, '#FF9F43', 1.15);
    }
  }

  private generateFallingPreview(): NextFallingPreview {
    this.piecesSpawned += 1;
    const pool = this.getFallingShapePool();
    const tpl = pool[Math.floor(this.random() * pool.length)];
    const cells = normalizeCells(tpl.cells);

    // Occasional special block (~every 7-9 pieces, starting from piece #5)
    let special: SpecialBlockKind = 'none';
    let specialCellIdx = -1;
    if (this.piecesSpawned >= 5 && this.random() < 0.16) {
      const roll = this.random();
      if (roll < 0.4) special = 'star';
      else if (roll < 0.75) special = 'bomb';
      else special = 'snow';
      specialCellIdx = Math.floor(this.random() * cells.length);
    }

    return {
      shapeId: tpl.id,
      cells,
      colorId: tpl.colorId,
      special,
      specialCellIdx,
    };
  }

  private getFallingShapePool(): ShapeTemplate[] {
    const easy = FALLING_SHAPES.filter((s) => s.tier === 'easy');
    const classic = FALLING_SHAPES.filter((s) => s.tier === 'classic');
    const tricky = FALLING_SHAPES.filter((s) => s.tier === 'tricky');

    const pool: ShapeTemplate[] = [];
    // Always keep kid-friendly pieces in the mix (higher weight early on)
    const easyWeight = this.speedLevel <= 2 ? 2 : 1;
    for (let i = 0; i < easyWeight; i++) {
      pool.push(...easy);
    }
    pool.push(...classic, ...classic);

    // Only sprinkle S/Z rarely once kid is warmed up (speedLevel >= 3)
    if (this.speedLevel >= 3) {
      pool.push(...tricky);
    }
    return pool;
  }

  private spawnNextFallingPiece(): void {
    const next = this.nextPiece ?? this.generateFallingPreview();
    this.nextPiece = this.generateFallingPreview();

    const bounds = getShapeBounds(next.cells);
    const startCol = Math.floor((this.cols - bounds.cols) / 2);
    const startRow = 0;

    if (!this.canOccupy(next.cells, startRow, startCol)) {
      this.activePiece = null;
      this.finishGame('top_out');
      return;
    }

    this.activePiece = {
      shapeId: next.shapeId,
      cells: next.cells.map((p) => ({ ...p })),
      row: startRow,
      col: startCol,
      colorId: next.colorId,
      special: next.special,
      specialCellIdx: next.specialCellIdx,
      faceSeed: Math.floor(this.random() * 100),
    };
    this.fallAccum = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
  }

  // ==================== PLACEMENT MODE (BLOCK BLAST) ====================

  private stepPlacementMode(dt: number): void {
    // Strict countdown timer!
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);

    const wholeSec = Math.ceil(this.timeRemaining);
    if (wholeSec <= 5 && wholeSec > 0 && wholeSec !== this.lastAnnouncedSecond) {
      this.lastAnnouncedSecond = wholeSec;
      this.events.onTimerTick?.(wholeSec);
    }

    // Handle flying 2nd-tap hint assist animation
    if (this.flyingAssist) {
      this.flyingAssist.progress += dt / this.flyingAssist.duration;
      if (this.flyingAssist.progress >= 1) {
        const anim = this.flyingAssist;
        this.flyingAssist = null;
        this.commitTrayPiecePlacement(anim.trayIndex, anim.targetRow, anim.targetCol);
      }
    }

    if (this.timeRemaining <= 0) {
      this.flyingAssist = null;
      this.finishGame('time_up');
    }
  }

  canPlaceTrayPiece(trayIndex: number, baseRow: number, baseCol: number): boolean {
    if (this.mode !== 'placement' || this.gameOver) return false;
    const piece = this.tray[trayIndex];
    if (!piece) return false;
    return this.canPlaceCellsOnPlacementBoard(piece.cells, baseRow, baseCol);
  }

  private canPlaceCellsOnPlacementBoard(cells: readonly CellCoord[], baseRow: number, baseCol: number): boolean {
    for (const cell of cells) {
      const r = baseRow + cell.r;
      const c = baseCol + cell.c;
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return false;
      if (this.grid[r][c] !== null) return false;
    }
    return true;
  }

  placeTrayPiece(trayIndex: number, baseRow: number, baseCol: number): boolean {
    if (this.flyingAssist) return false;
    if (!this.canPlaceTrayPiece(trayIndex, baseRow, baseCol)) return false;
    this.onPlayerInput();
    this.commitTrayPiecePlacement(trayIndex, baseRow, baseCol);
    return true;
  }

  private commitTrayPiecePlacement(trayIndex: number, baseRow: number, baseCol: number): void {
    const piece = this.tray[trayIndex];
    if (!piece) return;
    if (!this.canPlaceCellsOnPlacementBoard(piece.cells, baseRow, baseCol)) return;

    this.tray[trayIndex] = null;
    this.activeHint = null;
    this.idleTimer = 0;

    const placedCoords: Array<{ r: number; c: number; special: SpecialBlockKind }> = [];
    for (let i = 0; i < piece.cells.length; i++) {
      const cell = piece.cells[i];
      const r = baseRow + cell.r;
      const c = baseCol + cell.c;
      const sp: SpecialBlockKind = i === piece.specialCellIdx ? piece.special : 'none';
      this.grid[r][c] = {
        colorId: sp === 'wildcard' || sp === 'star' ? 'rainbow' : piece.colorId,
        special: sp,
        faceSeed: (piece.faceSeed + i * 23) % 100,
        spawnBounce: 1,
        moodJump: 0,
      };
      placedCoords.push({ r, c, special: sp });
    }

    this.score += placedCoords.length * 8;
    this.addFeverCharge(8);
    this.events.onPlace?.();

    // Handle Placement mode special powers
    let specialCleared = 0;
    for (const placed of placedCoords) {
      if (placed.special === 'star') {
        specialCleared += this.clearRowAndColSpecial(placed.r, placed.c);
      } else if (placed.special === 'bomb') {
        specialCleared += this.clearBombArea(placed.r, placed.c);
      } else if (placed.special === 'wildcard') {
        const bonus = 60 * (this.isFeverActive ? 2 : 1);
        this.score += bonus;
        this.addFeverCharge(18);
        this.spawnCellPopParticles(placed.r, placed.c, 'rainbow', 10);
        this.addBanner((placed.c + 0.5) / this.cols, Math.max(0.2, (placed.r + 0.5) / this.rows), `🌈 +${bonus}!`, '#B388FF', 1.15);
      }
    }

    // Check ALL full rows AND full columns simultaneously!
    const fullRows: number[] = [];
    const fullCols: number[] = [];

    for (let r = 0; r < this.rows; r++) {
      if (this.grid[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }
    for (let c = 0; c < this.cols; c++) {
      let colFull = true;
      for (let r = 0; r < this.rows; r++) {
        if (this.grid[r][c] === null) {
          colFull = false;
          break;
        }
      }
      if (colFull) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    if (totalLines > 0) {
      const toClear = new Set<string>();
      for (const r of fullRows) {
        this.beams.push({
          kind: 'row',
          index: r,
          color: this.isFeverActive ? '#FF7EB6' : '#52D681',
          life: 0.42,
          maxLife: 0.42,
        });
        for (let c = 0; c < this.cols; c++) toClear.add(`${r},${c}`);
      }
      for (const c of fullCols) {
        this.beams.push({
          kind: 'col',
          index: c,
          color: this.isFeverActive ? '#FFD93D' : '#4FC3F7',
          life: 0.42,
          maxLife: 0.42,
        });
        for (let r = 0; r < this.rows; r++) toClear.add(`${r},${c}`);
      }

      for (const key of toClear) {
        const [rStr, cStr] = key.split(',');
        const r = Number(rStr);
        const c = Number(cStr);
        const cell = this.grid[r][c];
        this.spawnCellPopParticles(r, c, cell?.colorId ?? 'sky', 5);
        this.grid[r][c] = null;
      }

      const midY = fullRows.length > 0 ? (fullRows[0] + 0.5) / this.rows : 0.45;
      this.awardLineClearPoints(totalLines, midY);
    } else if (specialCleared > 0) {
      this.score += specialCleared * 12 * (this.isFeverActive ? 2 : 1);
      this.makeBoardCheer();
    } else {
      this.combo = 0;
    }

    // Refill tray if all 3 pieces have been placed
    if (this.tray.every((item) => item === null)) {
      this.refillTray();
    }

    // Kid-friendly Auto-Rescue if no remaining tray piece fits anywhere!
    if (!this.hasAnyValidPlacementMove()) {
      this.triggerPlacementAutoRescue();
    }
  }

  private clearRowAndColSpecial(row: number, col: number): number {
    let cleared = 0;
    for (let c = 0; c < this.cols; c++) {
      const cell = this.grid[row][c];
      if (cell) {
        this.spawnCellPopParticles(row, c, cell.colorId, 5);
        this.grid[row][c] = null;
        cleared++;
      }
    }
    for (let r = 0; r < this.rows; r++) {
      const cell = this.grid[r][col];
      if (cell) {
        this.spawnCellPopParticles(r, col, cell.colorId, 5);
        this.grid[r][col] = null;
        cleared++;
      }
    }
    this.beams.push(
      { kind: 'row', index: row, color: '#FFD93D', life: 0.45, maxLife: 0.45 },
      { kind: 'col', index: col, color: '#FFD93D', life: 0.45, maxLife: 0.45 }
    );
    this.linesCleared += 2;
    this.addBanner((col + 0.5) / this.cols, Math.max(0.2, (row + 0.5) / this.rows), '⭐ CROSS CLEAR!', '#FFB703', 1.25);
    this.events.onLineClear?.(2, Math.max(1, this.combo + 1));
    this.triggerShake(0.2, 5);
    return cleared;
  }

  private refillTray(): void {
    this.traySetsSpawned += 1;
    const easy = PLACEMENT_SHAPES.filter((s) => s.tier === 'easy');
    const classic = PLACEMENT_SHAPES.filter((s) => s.tier === 'classic');
    const tricky = PLACEMENT_SHAPES.filter((s) => s.tier === 'tricky');

    // Guarantee at least 1 friendly small piece + 2 fun mixed pieces
    const picked: TrayPiece[] = [];

    // Decide if this refill gets a special 1x1 surprise piece (every ~3rd tray)
    const specialSlot =
      this.traySetsSpawned >= 2 && this.random() < 0.45 ? Math.floor(this.random() * 3) : -1;

    for (let i = 0; i < 3; i++) {
      if (i === specialSlot) {
        const roll = this.random();
        const special: SpecialBlockKind = roll < 0.36 ? 'star' : roll < 0.68 ? 'bomb' : 'wildcard';
        picked.push(this.createSpecial1x1TrayPiece(special));
        continue;
      }

      const pool =
        i === 0
          ? easy
          : this.score >= 500 && this.random() < 0.14
            ? [...classic, ...tricky]
            : [...easy, ...classic, ...classic];

      // Try up to 6 times to pick a piece that fits on the current board (keeps play super breezy!)
      let chosen = pool[Math.floor(this.random() * pool.length)];
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = pool[Math.floor(this.random() * pool.length)];
        if (this.doesShapeFitAnywhere(candidate.cells)) {
          chosen = candidate;
          break;
        }
      }
      picked.push(this.templateToTrayPiece(chosen));
    }

    this.tray = picked;
  }

  private createSpecial1x1TrayPiece(special: SpecialBlockKind): TrayPiece {
    const colorId: JellyColorId =
      special === 'star' ? 'lemon' : special === 'bomb' ? 'strawberry' : 'rainbow';
    return {
      uid: this.nextTrayUid++,
      shapeId: `special_${special}`,
      cells: [{ r: 0, c: 0 }],
      rows: 1,
      cols: 1,
      colorId,
      special,
      specialCellIdx: 0,
      faceSeed: Math.floor(this.random() * 100),
    };
  }

  private templateToTrayPiece(tpl: ShapeTemplate): TrayPiece {
    const cells = normalizeCells(tpl.cells);
    const bounds = getShapeBounds(cells);
    return {
      uid: this.nextTrayUid++,
      shapeId: tpl.id,
      cells,
      rows: bounds.rows,
      cols: bounds.cols,
      colorId: tpl.colorId,
      special: 'none',
      specialCellIdx: -1,
      faceSeed: Math.floor(this.random() * 100),
    };
  }

  private doesShapeFitAnywhere(cells: readonly CellCoord[]): boolean {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.canPlaceCellsOnPlacementBoard(cells, r, c)) return true;
      }
    }
    return false;
  }

  hasAnyValidPlacementMove(): boolean {
    if (this.mode !== 'placement') return true;
    for (const piece of this.tray) {
      if (piece && this.doesShapeFitAnywhere(piece.cells)) {
        return true;
      }
    }
    return false;
  }

  private triggerPlacementAutoRescue(): void {
    // Pick the 2 most filled rows to rainbow-sweep clean!
    const rowCounts = this.grid.map((row, r) => ({
      r,
      count: row.reduce((acc, cell) => acc + (cell ? 1 : 0), 0),
    }));
    rowCounts.sort((a, b) => b.count - a.count);
    const rescueRows = rowCounts.slice(0, 2).map((x) => x.r);

    for (const r of rescueRows) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell) {
          this.spawnCellPopParticles(r, c, 'rainbow', 5);
          this.grid[r][c] = null;
        }
      }
      this.beams.push({
        kind: 'rescue',
        index: r,
        color: '#B388FF',
        life: 0.55,
        maxLife: 0.55,
      });
    }

    // If a tall vertical piece still somehow doesn't fit, convert first non-null tray slot to Magic 1x1
    if (!this.hasAnyValidPlacementMove()) {
      const firstIdx = this.tray.findIndex((p) => p !== null);
      if (firstIdx >= 0) {
        this.tray[firstIdx] = this.createSpecial1x1TrayPiece('wildcard');
      }
    }

    this.addBanner(0.5, 0.45, '🌈 RAINBOW RESCUE!', '#B388FF', 1.25);
    this.makeBoardCheer();
    this.events.onAutoRescue?.();
  }

  // ==================== SHARED SCORING, FEVER & HINTS ====================

  private awardLineClearPoints(lines: number, bannerYNorm: number): void {
    this.linesCleared += lines;
    this.combo += 1;
    if (this.combo > this.bestCombo) {
      this.bestCombo = this.combo;
    }

    const baseLinePoints = [0, 100, 250, 450, 700][Math.min(4, lines)] ?? lines * 180;
    const comboBonus = (this.combo - 1) * 40;
    const mult = this.isFeverActive ? 2 : 1;
    const gained = (baseLinePoints + comboBonus) * mult;
    this.score += gained;

    this.addFeverCharge(lines * 28 + (this.combo > 1 ? 12 : 0));
    this.makeBoardCheer();
    this.triggerShake(0.16, Math.min(7, 2.5 + lines * 1.4));

    const label =
      this.combo >= 2
        ? `✨ COMBO x${this.combo}! +${gained}`
        : lines >= 2
          ? `🎉 SUPER x${lines}! +${gained}`
          : `+${gained}!`;
    this.addBanner(0.5, Math.max(0.18, Math.min(0.82, bannerYNorm)), label, this.isFeverActive ? '#FF595E' : '#2BB362', lines >= 2 || this.combo >= 2 ? 1.25 : 1.05);

    this.events.onLineClear?.(lines, this.combo);
  }

  private addFeverCharge(amount: number): void {
    if (this.feverRemaining > 0) return;
    this.feverCharge = Math.min(100, this.feverCharge + amount);
    if (this.feverCharge >= 100) {
      this.feverCharge = 0;
      this.feverRemaining = FEVER_DURATION_SECONDS;
      this.addBanner(0.5, 0.28, '🌈 RAINBOW FEVER x2!', '#FF595E', 1.35);
      this.spawnCelebrationConfetti(28);
      this.makeBoardCheer();
      this.events.onFeverStart?.();
    }
  }

  triggerHintAction(): 'shown' | 'assisted' | 'none' {
    if (this.gameOver || this.fallingAssist || this.flyingAssist) return 'none';

    // 2nd tap when hint is already visible -> Auto-Assist!
    if (this.activeHint) {
      if (this.mode === 'falling' && this.activeHint.mode === 'falling' && this.activePiece) {
        this.fallingAssist = {
          targetCells: this.activeHint.cells.map((p) => ({ ...p })),
          targetRow: this.activeHint.targetRow,
          targetCol: this.activeHint.targetCol,
          stepTimer: 0,
        };
        this.idleTimer = 0;
        this.events.onHintAssist?.();
        return 'assisted';
      }

      if (this.mode === 'placement' && this.activeHint.mode === 'placement') {
        const piece = this.tray[this.activeHint.trayIndex];
        if (piece && this.canPlaceTrayPiece(this.activeHint.trayIndex, this.activeHint.targetRow, this.activeHint.targetCol)) {
          this.flyingAssist = {
            trayIndex: this.activeHint.trayIndex,
            piece,
            targetRow: this.activeHint.targetRow,
            targetCol: this.activeHint.targetCol,
            progress: 0,
            duration: 0.28,
          };
          this.idleTimer = 0;
          this.events.onHintAssist?.();
          return 'assisted';
        }
      }
    }

    // 1st tap -> compute & show visual hint
    const hint = this.computeHint();
    if (!hint) return 'none';
    this.activeHint = hint;
    this.idleTimer = 0;
    this.events.onHintShown?.(false);
    return 'shown';
  }

  computeHint(): ActiveHint | null {
    if (this.gameOver) return null;
    if (this.mode === 'falling') {
      return this.computeFallingHint();
    }
    return this.computePlacementHint();
  }

  private computeFallingHint(): FallingHint | null {
    if (!this.activePiece) return null;

    let bestScore = -Infinity;
    let bestHint: FallingHint | null = null;

    const seenSignatures = new Set<string>();
    let currentCells = normalizeCells(this.activePiece.cells);

    for (let rot = 0; rot < 4; rot++) {
      const sig = cellsSignature(currentCells);
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        const bounds = getShapeBounds(currentCells);
        for (let col = 0; col <= this.cols - bounds.cols; col++) {
          if (!this.canOccupy(currentCells, 0, col)) continue;
          let row = 0;
          while (this.canOccupy(currentCells, row + 1, col)) {
            row += 1;
          }

          const evalScore = this.evaluateFallingLanding(currentCells, row, col, this.activePiece.special);
          if (evalScore > bestScore) {
            bestScore = evalScore;
            bestHint = {
              mode: 'falling',
              cells: currentCells.map((p) => ({ ...p })),
              targetRow: row,
              targetCol: col,
              rotationsNeeded: rot,
            };
          }
        }
      }
      currentCells = rotateCellsCW(currentCells);
    }

    return bestHint;
  }

  private evaluateFallingLanding(
    cells: readonly CellCoord[],
    baseRow: number,
    baseCol: number,
    special: SpecialBlockKind
  ): number {
    // Build lightweight occupancy matrix
    const occ: boolean[][] = this.grid.map((row) => row.map((cell) => cell !== null));
    let landingHeightSum = 0;
    for (const cell of cells) {
      const r = baseRow + cell.r;
      const c = baseCol + cell.c;
      if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
        occ[r][c] = true;
        landingHeightSum += this.rows - r;
      }
    }

    // Count completed lines
    let fullLines = 0;
    for (let r = 0; r < this.rows; r++) {
      if (occ[r].every(Boolean)) fullLines++;
    }

    // Count holes & column heights
    let holes = 0;
    const heights: number[] = [];
    for (let c = 0; c < this.cols; c++) {
      let seenBlock = false;
      let colHeight = 0;
      for (let r = 0; r < this.rows; r++) {
        if (occ[r][c]) {
          if (!seenBlock) {
            seenBlock = true;
            colHeight = this.rows - r;
          }
        } else if (seenBlock) {
          holes++;
        }
      }
      heights.push(colHeight);
    }

    let bumpiness = 0;
    for (let c = 0; c < heights.length - 1; c++) {
      bumpiness += Math.abs(heights[c] - heights[c + 1]);
    }

    let bonus = 0;
    if (special === 'bomb') {
      // Prefer hitting crowded spots with a bomb!
      let neighbors = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = baseRow + dr;
          const c = baseCol + dc;
          if (r >= 0 && r < this.rows && c >= 0 && c < this.cols && this.grid[r][c]) {
            neighbors++;
          }
        }
      }
      bonus += neighbors * 18;
    }

    return fullLines * 120 - holes * 36 - bumpiness * 6 - landingHeightSum * 4.5 + bonus;
  }

  private computePlacementHint(): PlacementHint | null {
    let bestScore = -Infinity;
    let bestHint: PlacementHint | null = null;

    for (let idx = 0; idx < this.tray.length; idx++) {
      const piece = this.tray[idx];
      if (!piece) continue;

      for (let r = 0; r <= this.rows - piece.rows; r++) {
        for (let c = 0; c <= this.cols - piece.cols; c++) {
          if (!this.canPlaceCellsOnPlacementBoard(piece.cells, r, c)) continue;
          const evalScore = this.evaluatePlacementSpot(piece, r, c);
          if (evalScore > bestScore) {
            bestScore = evalScore;
            bestHint = {
              mode: 'placement',
              trayIndex: idx,
              targetRow: r,
              targetCol: c,
              cells: piece.cells.map((p) => ({ ...p })),
            };
          }
        }
      }
    }

    return bestHint;
  }

  private evaluatePlacementSpot(piece: TrayPiece, baseRow: number, baseCol: number): number {
    const occ: boolean[][] = this.grid.map((row) => row.map((cell) => cell !== null));
    for (const cell of piece.cells) {
      occ[baseRow + cell.r][baseCol + cell.c] = true;
    }

    let fullRows = 0;
    let almostFull = 0;
    for (let r = 0; r < this.rows; r++) {
      const cnt = occ[r].reduce((s, v) => s + (v ? 1 : 0), 0);
      if (cnt === this.cols) fullRows++;
      else if (cnt >= this.cols - 1) almostFull++;
    }

    let fullCols = 0;
    for (let c = 0; c < this.cols; c++) {
      let cnt = 0;
      for (let r = 0; r < this.rows; r++) {
        if (occ[r][c]) cnt++;
      }
      if (cnt === this.rows) fullCols++;
      else if (cnt >= this.rows - 1) almostFull++;
    }

    // Count snugness (touching edges or existing cells)
    let touchScore = 0;
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const cell of piece.cells) {
      const r = baseRow + cell.r;
      const c = baseCol + cell.c;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols || this.grid[nr][nc]) {
          touchScore += 1;
        }
      }
    }

    let specialBonus = 0;
    if (piece.special === 'star') {
      let rowColFilled = 0;
      for (let c = 0; c < this.cols; c++) if (this.grid[baseRow][c]) rowColFilled++;
      for (let r = 0; r < this.rows; r++) if (this.grid[r][baseCol]) rowColFilled++;
      specialBonus = rowColFilled * 20;
    } else if (piece.special === 'bomb') {
      let areaFilled = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = baseRow + dr;
          const nc = baseCol + dc;
          if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.grid[nr][nc]) {
            areaFilled++;
          }
        }
      }
      specialBonus = areaFilled * 22;
    }

    return (fullRows + fullCols) * 160 + almostFull * 18 + touchScore * 4.5 + piece.cells.length * 3 + specialBonus;
  }

  private onPlayerInput(): void {
    this.idleTimer = 0;
  }

  private makeBoardCheer(): void {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell) {
          cell.moodJump = 1;
        }
      }
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private addBanner(x: number, y: number, text: string, color: string, scale = 1): void {
    this.banners.push({
      x,
      y,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale,
    });
  }

  private spawnCellPopParticles(row: number, col: number, colorId: JellyColorId, count: number): void {
    const palette = JELLY_PALETTES[colorId];
    const colors = [palette.fill, palette.light, '#FFD93D', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2;
      const speed = 1.6 + this.random() * 4.4;
      this.particles.push({
        x: col + 0.5,
        y: row + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 0.14 + this.random() * 0.18,
        color: colors[i % colors.length],
        life: 0.45 + this.random() * 0.35,
        maxLife: 0.8,
        kind: i % 3 === 0 ? 'star' : 'confetti',
        rotation: this.random() * Math.PI * 2,
        vRot: (this.random() - 0.5) * 12,
      });
    }
  }

  private spawnSnowBurst(x: number, y: number): void {
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: x + (this.random() - 0.5) * 4,
        y: y + (this.random() - 0.5) * 3,
        vx: (this.random() - 0.5) * 1.4,
        vy: -1.5 - this.random() * 1.5,
        size: 0.18 + this.random() * 0.14,
        color: i % 2 === 0 ? '#FFFFFF' : '#B0E7FF',
        life: 0.9 + this.random() * 0.5,
        maxLife: 1.4,
        kind: 'snow',
        rotation: 0,
        vRot: 3,
      });
    }
  }

  private spawnCelebrationConfetti(count: number): void {
    const colors = ['#FF6B8B', '#FFD93D', '#4ED986', '#4FC3F7', '#B388FF', '#FF9F43'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: this.random() * this.cols,
        y: 0.5 + this.random() * 2,
        vx: (this.random() - 0.5) * 4,
        vy: -2 - this.random() * 4,
        size: 0.18 + this.random() * 0.18,
        color: colors[i % colors.length],
        life: 0.8 + this.random() * 0.6,
        maxLife: 1.4,
        kind: i % 2 === 0 ? 'star' : 'confetti',
        rotation: this.random() * Math.PI * 2,
        vRot: (this.random() - 0.5) * 10,
      });
    }
  }

  private finishGame(reason: 'top_out' | 'time_up'): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.endedBy = reason;
    this.activeHint = null;
    this.spawnCelebrationConfetti(32);
    this.events.onGameOver?.(this.getSummary());
  }
}

export interface InputSnapshot {
  moveX: number;
  moveZ: number;
  sprintHeld: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
  attackPressed: boolean;
  dodgePressed: boolean;
  weaponSwitch: 'sword' | 'bow' | 'staff' | null;
  camDeltaYaw: number;
  camDeltaPitch: number;
  camZoomDelta: number;
}

export class InputManager {
  private keys = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private attackQueued = false;
  private dodgeQueued = false;
  private weaponSwitchQueued: 'sword' | 'bow' | 'staff' | null = null;

  // Virtual touch controls state
  private joyX = 0;
  private joyZ = 0;
  private touchSprintHeld = false;
  private touchJumpHeld = false;

  // Camera drag deltas
  private pendingCamYaw = 0;
  private pendingCamPitch = 0;
  private pendingZoom = 0;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onVisibilityBound: () => void;

  public onPauseToggle?: () => void;
  public onMuteToggle?: () => void;
  public onStartKey?: () => void;
  public onMapToggle?: () => void;
  public onLivesToggle?: () => void;
  public onInventoryToggle?: () => void;
  public onBuildToggle?: () => void;
  public onRotateBuilding?: () => void;
  public onQuestsToggle?: () => void;
  public onCycleWeather?: () => void;
  public onAdvanceTime?: () => void;

  constructor() {
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.clearAll.bind(this);
    this.onVisibilityBound = () => {
      if (document.hidden) this.clearAll();
    };
  }

  public attach(): void {
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
  }

  public clearAll(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.interactQueued = false;
    this.attackQueued = false;
    this.dodgeQueued = false;
    this.weaponSwitchQueued = null;
    this.joyX = 0;
    this.joyZ = 0;
    this.touchSprintHeld = false;
    this.touchJumpHeld = false;
    this.pendingCamYaw = 0;
    this.pendingCamPitch = 0;
    this.pendingZoom = 0;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (code === 'Escape' || code === 'KeyP') {
        this.onPauseToggle?.();
        return;
      }
      if (code === 'KeyM') {
        this.onMuteToggle?.();
        return;
      }
      if (code === 'KeyN' || code === 'Tab') {
        e.preventDefault();
        this.onMapToggle?.();
        return;
      }
      if (code === 'KeyL') {
        this.onLivesToggle?.();
        return;
      }
      if (code === 'KeyI' || code === 'KeyB') {
        this.onInventoryToggle?.();
        return;
      }
      if (code === 'KeyG') {
        this.onBuildToggle?.();
        return;
      }
      if (code === 'KeyT') {
        this.onRotateBuilding?.();
        return;
      }
      if (code === 'KeyU') {
        this.onQuestsToggle?.();
        return;
      }
      if (code === 'KeyV') {
        this.onCycleWeather?.();
        return;
      }
      if (code === 'KeyO') {
        this.onAdvanceTime?.();
        return;
      }
      if (code === 'Enter' || code === 'Space') {
        this.onStartKey?.();
      }
      if (code === 'Space') {
        this.jumpQueued = true;
      }
      if (code === 'KeyF' || code === 'KeyE') {
        this.interactQueued = true;
      }
      if (code === 'KeyJ' || code === 'KeyX') {
        this.attackQueued = true;
      }
      if (code === 'KeyK' || code === 'KeyC') {
        this.dodgeQueued = true;
      }
      if (code === 'Digit1') this.weaponSwitchQueued = 'sword';
      if (code === 'Digit2') this.weaponSwitchQueued = 'bow';
      if (code === 'Digit3') this.weaponSwitchQueued = 'staff';
    }

    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  public setJoystick(x: number, z: number): void {
    this.joyX = Math.max(-1, Math.min(1, x));
    this.joyZ = Math.max(-1, Math.min(1, z));
  }

  public setTouchSprint(held: boolean): void {
    this.touchSprintHeld = held;
  }

  public triggerTouchJump(pressed: boolean): void {
    if (pressed && !this.touchJumpHeld) {
      this.jumpQueued = true;
    }
    this.touchJumpHeld = pressed;
  }

  public triggerInteract(): void {
    this.interactQueued = true;
  }

  public triggerAttack(): void {
    this.attackQueued = true;
  }

  public triggerDodge(): void {
    this.dodgeQueued = true;
  }

  public triggerWeaponSwitch(w: 'sword' | 'bow' | 'staff'): void {
    this.weaponSwitchQueued = w;
  }

  public addCameraDrag(dx: number, dy: number): void {
    this.pendingCamYaw -= dx * 0.0062;
    this.pendingCamPitch += dy * 0.0046;
  }

  public addZoom(delta: number): void {
    this.pendingZoom += delta;
  }

  public consume(dt: number): InputSnapshot {
    let moveX = this.joyX;
    let moveZ = this.joyZ;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;

    // Optional keyboard camera yaw turning (Q / R)
    let keyYaw = 0;
    if (this.keys.has('KeyQ')) keyYaw += 1.9 * dt;
    if (this.keys.has('KeyR')) keyYaw -= 1.9 * dt;

    const snap: InputSnapshot = {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveZ: Math.max(-1, Math.min(1, moveZ)),
      sprintHeld:
        this.touchSprintHeld || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.touchJumpHeld || this.keys.has('Space'),
      jumpPressed: this.jumpQueued,
      interactPressed: this.interactQueued,
      attackPressed: this.attackQueued,
      dodgePressed: this.dodgeQueued,
      weaponSwitch: this.weaponSwitchQueued,
      camDeltaYaw: this.pendingCamYaw + keyYaw,
      camDeltaPitch: this.pendingCamPitch,
      camZoomDelta: this.pendingZoom,
    };

    this.jumpQueued = false;
    this.interactQueued = false;
    this.attackQueued = false;
    this.dodgeQueued = false;
    this.weaponSwitchQueued = null;
    this.pendingCamYaw = 0;
    this.pendingCamPitch = 0;
    this.pendingZoom = 0;

    return snap;
  }
}

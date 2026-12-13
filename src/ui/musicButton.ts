import { MUSIC_SETTINGS, cycleMusicLevel } from '../audio/music';
import { unlockAudio } from '../audio/sfx';

/**
 * A small music button in the bottom-right corner (over the end of the item bar): a pixel note
 * with sound waves. Click it (or press M) to go ON -> QUIET -> OFF. Drawn at the game's own pixel
 * size, so it matches the overlay.
 */
const NOTE = [
  '....XXXX',
  '....XXXX',
  '....X..X',
  '....X..X',
  '....X..X',
  '..XXX.XX',
  '.XXXXXXX',
  '.XXX.XX.',
  '..X.....',
];

export class MusicButton {
  readonly el: HTMLCanvasElement;
  readonly w = 16;
  readonly h = 13;
  private hot = false;

  constructor(parent: HTMLElement, private readonly gameW: number, private readonly gameH: number) {
    this.el = document.createElement('canvas');
    this.el.width = this.w;
    this.el.height = this.h;
    Object.assign(this.el.style, { position: 'absolute', imageRendering: 'pixelated', cursor: 'pointer', zIndex: '5' });
    this.el.title = 'Music (M)';
    parent.appendChild(this.el);
    // the game listens on window: keep this click to ourselves
    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      unlockAudio();
      this.toggle();
    });
    this.el.addEventListener('pointerenter', () => ((this.hot = true), this.draw()));
    this.el.addEventListener('pointerleave', () => ((this.hot = false), this.draw()));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') this.toggle();
    });
    this.draw();
  }

  toggle() {
    cycleMusicLevel();
    this.draw();
  }

  /** Same placement as the overlay: left/top/size of the game area in CSS pixels. */
  place(left: number, top: number, cssW: number, cssH: number) {
    const s = cssW / this.gameW;
    Object.assign(this.el.style, {
      left: `${left + (this.gameW - this.w - 3) * s}px`,
      top: `${top + (this.gameH - this.h - 2) * (cssH / this.gameH)}px`,
      width: `${this.w * s}px`,
      height: `${this.h * s}px`,
    });
  }

  private draw() {
    const c = this.el.getContext('2d')!;
    const { w, h } = this;
    const level = MUSIC_SETTINGS.level;
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(20,10,28,0.92)';
    c.fillRect(1, 0, w - 2, h);
    c.fillRect(0, 1, w, h - 2);
    c.fillStyle = this.hot ? '#c9a24a' : '#5a3d6e';
    c.fillRect(1, 0, w - 2, 1);
    c.fillRect(1, h - 1, w - 2, 1);
    c.fillRect(0, 1, 1, h - 2);
    c.fillRect(w - 1, 1, 1, h - 2);
    const ink = level === 0 ? '#6a5a7a' : this.hot ? '#fff2b8' : '#f2c75c';
    c.fillStyle = ink;
    NOTE.forEach((row, y) => [...row].forEach((ch, x) => ch === 'X' && c.fillRect(2 + x, 2 + y, 1, 1)));
    // sound waves: two for on, one for quiet, a cross for off
    if (level === 0) {
      c.fillStyle = '#e0605a';
      for (let i = 0; i < 4; i++) {
        c.fillRect(10 + i, 4 + i, 1, 1);
        c.fillRect(13 - i, 4 + i, 1, 1);
      }
    } else {
      c.fillRect(11, 5, 1, 3);
      if (level >= 1) c.fillRect(13, 4, 1, 5);
    }
  }
}

/* Unified pointer (mouse/touch) and keyboard input manager */
class InputHandler {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.isDrawing = false;
    this.x = 0;
    this.y = 0;

    this._bindEvents();
  }

  _getPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  _bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (e.button === 2) {
        this.callbacks.onToggleMetal?.();
        return;
      }
      this.canvas.setPointerCapture(e.pointerId);
      const pos = this._getPos(e);
      this.x = pos.x;
      this.y = pos.y;
      this.isDrawing = true;
      this.callbacks.onStrokeStart?.(pos.x, pos.y);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const pos = this._getPos(e);
      this.x = pos.x;
      this.y = pos.y;
      if (this.isDrawing) {
        this.callbacks.onStrokeMove?.(pos.x, pos.y);
      }
    });

    const endStroke = () => {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      this.callbacks.onStrokeEnd?.();
    };

    this.canvas.addEventListener("pointerup", endStroke);
    this.canvas.addEventListener("pointercancel", endStroke);
    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        this.callbacks.onToggleMetal?.();
      } else if (e.key === "r" || e.key === "R") {
        this.callbacks.onResetLevel?.();
      }
    });
  }
}

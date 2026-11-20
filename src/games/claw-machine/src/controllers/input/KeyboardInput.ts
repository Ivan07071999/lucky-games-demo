import { DROP_KEYS, MOVE_KEY_TO_AXIS } from './inputBindings';
import type { AxisBinding } from './inputTypes';

interface KeyboardInputCallbacks {
  readonly onMovePressed: (code: string, binding: AxisBinding) => void;
  readonly onMoveReleased: (code: string) => void;
  readonly onDropRequested: () => void;
  readonly onBlur: () => void;
}

export class KeyboardInput {
  private readonly callbacks: KeyboardInputCallbacks;
  private readonly heldMoveKeys = new Set<string>();
  private readonly heldDropKeys = new Set<string>();
  private listening = false;

  constructor(callbacks: KeyboardInputCallbacks) {
    this.callbacks = callbacks;
  }

  start(): void {
    if (this.listening) {
      return;
    }

    this.listening = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  stop(): void {
    if (!this.listening) {
      return;
    }

    this.listening = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.clearHeldKeys();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (isEditableFocus() || isEditableElement(event.target as Element)) {
      return;
    }

    if (DROP_KEYS.has(event.code)) {
      this.handleDropKeyDown(event);
      return;
    }

    const binding = MOVE_KEY_TO_AXIS[event.code];
    if (!binding || event.repeat || this.heldMoveKeys.has(event.code)) {
      return;
    }

    event.preventDefault();
    this.heldMoveKeys.add(event.code);
    this.callbacks.onMovePressed(event.code, binding);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    if (DROP_KEYS.has(event.code)) {
      this.heldDropKeys.delete(event.code);
      return;
    }

    if (!MOVE_KEY_TO_AXIS[event.code]) {
      return;
    }

    this.heldMoveKeys.delete(event.code);
    this.callbacks.onMoveReleased(event.code);
  };

  private handleBlur = (): void => {
    this.clearHeldKeys();
    this.callbacks.onBlur();
  };

  private handleDropKeyDown(event: KeyboardEvent): void {
    if (event.repeat || this.heldDropKeys.has(event.code)) {
      return;
    }

    event.preventDefault();
    this.heldDropKeys.add(event.code);
    this.callbacks.onDropRequested();
  }

  private clearHeldKeys(): void {
    this.heldMoveKeys.clear();
    this.heldDropKeys.clear();
  }
}

function isEditableFocus(): boolean {
  return isEditableElement(document.activeElement);
}

function isEditableElement(element: Element | null): boolean {
  if (!element || !(element instanceof HTMLElement)) {
    return false;
  }

  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    element.isContentEditable
  );
}

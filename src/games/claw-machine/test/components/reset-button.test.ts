import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MockContainer, MockRectangle, childAt, emitTestEvent } from './pixi-test-utils';
import { ResetButton } from '../../src/components/reset-button';

describe('ResetButton', () => {
  let button: ResetButton;

  beforeEach(() => {
    button = new ResetButton();
  });

  it('renders RESET label with static hit area and pointer cursor', () => {
    expect(button).toBeInstanceOf(MockContainer);
    const label = childAt<{ label: string }>(button, 0);
    expect(label.label).toBe('RESET');
    expect(button.eventMode).toBe('static');
    expect(button.cursor).toBe('pointer');
    expect(button.hitArea).toBeInstanceOf(MockRectangle);
  });

  it('invokes reset handler on pointertap and springs scale on press', () => {
    const onReset = vi.fn();
    button.setResetHandler(onReset);
    emitTestEvent(button, 'pointertap');
    expect(onReset).toHaveBeenCalledOnce();

    emitTestEvent(button, 'pointerdown');
    expect(button.scale.x).toBeCloseTo(0.95);
    emitTestEvent(button, 'pointerup');
    expect(button.scale.x).toBe(1);
  });
});

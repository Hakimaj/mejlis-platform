import { describe, expect, it } from 'vitest';
import { decideWheelAction, isGestureHintVisible, shouldFitBounds } from '../useCooperativeGestures';

describe('cooperative map gesture decisions', () => {
  it('lets plain wheel events scroll the page and display a hint', () => {
    expect(decideWheelAction({ ctrlKey: false, metaKey: false, deltaY: 100 })).toBe('hint');
    expect(decideWheelAction({ ctrlKey: false, metaKey: false, deltaY: 0 })).toBe('scrollPage');
  });

  it('zooms for Ctrl, Command, and browser pinch wheel events', () => {
    expect(decideWheelAction({ ctrlKey: true, metaKey: false, deltaY: 100 })).toBe('zoom');
    expect(decideWheelAction({ ctrlKey: false, metaKey: true, deltaY: 100 })).toBe('zoom');
    expect(decideWheelAction({ ctrlKey: true, metaKey: false, deltaY: -20 })).toBe('zoom');
  });

  it('expires the gesture hint after 1.2 seconds', () => {
    expect(isGestureHintVisible(1000, 2199)).toBe(true);
    expect(isGestureHintVisible(1000, 2200)).toBe(false);
  });

  it('fits result bounds only when the result key changes', () => {
    expect(shouldFitBounds(undefined, 'a')).toBe(true);
    expect(shouldFitBounds('a', 'a')).toBe(false);
    expect(shouldFitBounds('a', 'b')).toBe(true);
  });
});

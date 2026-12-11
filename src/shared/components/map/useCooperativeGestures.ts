export type WheelAction = 'zoom' | 'scrollPage' | 'hint';

export interface WheelIntent {
  ctrlKey: boolean;
  metaKey: boolean;
  deltaY: number;
}

export function decideWheelAction(event: WheelIntent): WheelAction {
  if (event.ctrlKey || event.metaKey) return 'zoom';
  return event.deltaY === 0 ? 'scrollPage' : 'hint';
}

export function isGestureHintVisible(shownAt: number, now: number, duration = 1200) {
  return now - shownAt < duration;
}

export function shouldFitBounds(previousKey: string | undefined, nextKey: string) {
  return previousKey !== nextKey;
}

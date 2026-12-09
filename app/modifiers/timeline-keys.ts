import { modifier } from 'ember-modifier';

interface TimelineKeysSignature {
  Element: HTMLElement;
  Args: {
    Positional: [step: (steps: number) => void, close: () => void];
  };
}

// While the map timeline is open: ← and → move it by one step (with Shift, by
// six: an hour) within the day shown; Escape closes it. On the slider itself
// too, so the keys behave the same wherever the focus is.
// Keys typed into a text field (search) are left alone.
// Listens in the capture phase and stops the keys it handles, so they don't also
// reach MapLibre's own keyboard handler (arrows pan and, with Shift, rotate the
// map) when the map has focus.
const timelineKeys = modifier<TimelineKeysSignature>(
  (_element, [step, close]) => {
    const handleKeydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isSlider =
        target instanceof HTMLInputElement && target.type === 'range';
      const isTextField =
        !isSlider &&
        (target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          target?.isContentEditable === true);

      if (isTextField || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === 'Escape') {
        close();
      } else if (event.key === 'ArrowLeft') {
        step(event.shiftKey ? -6 : -1);
      } else if (event.key === 'ArrowRight') {
        step(event.shiftKey ? 6 : 1);
      } else {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener('keydown', handleKeydown, { capture: true });
    return () =>
      window.removeEventListener('keydown', handleKeydown, { capture: true });
  }
);

export default timelineKeys;

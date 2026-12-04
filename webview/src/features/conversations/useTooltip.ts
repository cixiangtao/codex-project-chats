import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { ViewState } from '../../../../src/protocol';

interface Target {
  button: HTMLButtonElement;
  groupKey: string;
  id: string;
}

/** Own one hover/focus target and cancel all delayed work when the view unmounts. */
export function useTooltip({ groups, opening }: ViewState) {
  const [selection, setSelection] = useState<Target | null>(null);
  const target = useMemo(() => {
    if (!selection) return null;
    const group = groups.find((item) => item.key === selection.groupKey);
    const chat = group?.chats.find((item) => item.id === selection.id);
    return chat ? { button: selection.button, chat, cwd: chat.cwd } : null;
  }, [groups, selection]);
  // Forget a removed or disabled row even if a later refresh brings its ID back.
  if (selection && (!target || opening)) setSelection(null);
  const element = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const frame = useRef<number | undefined>(undefined);
  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = undefined;
  }, []);
  const hide = useCallback(() => {
    cancel();
    setSelection(null);
  }, [cancel]);
  const show = useCallback(
    (button: HTMLButtonElement) => {
      cancel();
      const details = button.closest('details');
      const groupKey = details?.dataset.key;
      const id = button.dataset.id;
      if (!button.isConnected || button.disabled || !details?.open || !groupKey || !id) return;
      setSelection({ button, groupKey, id });
    },
    [cancel],
  );
  const enter = (button: HTMLButtonElement) => {
    cancel();
    timer.current = setTimeout(() => show(button), 350);
  };
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(hide, 120);
  };
  const focus = (button: HTMLButtonElement) => {
    hide();
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      if (document.activeElement === button) show(button);
    });
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    const scroll = (event: Event) => {
      if (frame.current !== undefined) return;
      if (!(event.target instanceof Node) || !element.current?.contains(event.target)) hide();
    };
    window.addEventListener('keydown', escape);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', hide);
    window.addEventListener('blur', hide);
    return () => {
      cancel();
      window.removeEventListener('keydown', escape);
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', hide);
      window.removeEventListener('blur', hide);
    };
  }, [hide, cancel]);
  useLayoutEffect(() => {
    const node = element.current;
    if (!node || !target) return;
    // Measure before paint, preserving the left-side pointer lane and anchor clearance.
    node.style.maxHeight = '';
    const anchor = target.button.getBoundingClientRect();
    const bounds = node.getBoundingClientRect();
    const above = anchor.top - 12;
    const below = window.innerHeight - anchor.bottom - 12;
    const placeAbove = bounds.height <= above || above >= below;
    node.style.left = `${window.innerWidth - bounds.width - 12}px`;
    node.style.maxHeight = `${Math.max(0, Math.min(180, placeAbove ? above : below))}px`;
    const height = node.getBoundingClientRect().height;
    node.style.top = `${Math.max(8, placeAbove ? anchor.top - height - 4 : anchor.bottom + 4)}px`;
  }, [target]);
  return { target, element, hide, enter, leave, focus, cancel };
}
export type Tooltip = ReturnType<typeof useTooltip>;

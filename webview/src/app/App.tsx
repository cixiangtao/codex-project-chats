import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { ViewState } from '../../../src/protocol';
import { ScopeSwitcher } from '../components/header/ScopeSwitcher';
import { SearchInput } from '../components/header/SearchInput';
import { Toolbar } from '../components/header/Toolbar';
import { StatusArea } from '../components/status/StatusArea';
import { ConversationList } from '../features/conversations/ConversationList';
import { ConversationTooltip } from '../features/conversations/ConversationTooltip';
import { useConversationFocus } from '../features/conversations/useConversationFocus';
import { useTooltip } from '../features/conversations/useTooltip';
import type { WebviewApi } from '../host/types';
import { useHostBridge } from '../host/useHostBridge';

const initialState: ViewState = {
  type: 'state',
  scope: 'current',
  search: '',
  groups: [],
  busy: true,
  opening: null,
  error: '',
  hasMore: false,
  count: 0,
  hasWorkspace: true,
};

/** Compose host state with the interface; capture focus before applying each host update. */
export function App({ host }: { host: WebviewApi }) {
  const [state, setState] = useState(initialState);
  const header = useRef<HTMLElement>(null);
  const allProjectsButton = useRef<HTMLButtonElement>(null);
  const refreshButton = useRef<HTMLButtonElement>(null);
  const loadMoreButton = useRef<HTMLButtonElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const listEnd = useRef<HTMLSpanElement>(null);
  const wasLoadMoreFocused = useRef(false);
  useLayoutEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement;
    // Reserve space for the sticky header when the browser scrolls a focused row into view.
    const update = () => {
      root.style.setProperty(
        '--sidebar-header-height',
        `${element.getBoundingClientRect().height}px`,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--sidebar-header-height');
    };
  }, []);
  const tooltip = useTooltip(state);
  const { register, remember } = useConversationFocus(state);
  const receive = useCallback(
    (next: ViewState) => {
      remember();
      // Capture focus before a final page or an error hides the load-more button.
      wasLoadMoreFocused.current = document.activeElement === loadMoreButton.current;
      setState(next);
    },
    [remember],
  );
  useLayoutEffect(() => {
    if (!wasLoadMoreFocused.current) return;
    wasLoadMoreFocused.current = false;
    const active = document.activeElement;
    if (active !== document.body && active !== loadMoreButton.current) return;
    if (state.error) retryButton.current?.focus();
    else if (!state.hasMore) (state.count ? listEnd : refreshButton).current?.focus();
  }, [state]);
  const send = useHostBridge(host, receive);
  const viewAllProjects = () => {
    allProjectsButton.current?.focus();
    send({ type: 'scope', value: 'all' });
  };
  const retryConversations = () => {
    refreshButton.current?.focus();
    send({ type: 'refresh' });
  };

  return (
    <>
      <header ref={header}>
        <ScopeSwitcher scope={state.scope} send={send} allProjectsButton={allProjectsButton} />
        <SearchInput value={state.search} send={send} />
        <Toolbar state={state} send={send} refreshButton={refreshButton} />
      </header>
      <ConversationList
        state={state}
        host={host}
        send={send}
        register={register}
        tooltip={tooltip}
      />
      <StatusArea
        state={state}
        send={send}
        loadMoreButton={loadMoreButton}
        retryButton={retryButton}
        listEnd={listEnd}
        onViewAll={viewAllProjects}
        onRetry={retryConversations}
      />
      <ConversationTooltip tooltip={tooltip} />
    </>
  );
}

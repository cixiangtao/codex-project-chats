import type { Ref } from 'react';

import type { ViewState } from '../../../../src/protocol';
import type { SendMessage } from '../../host/types';
import { useStrings } from '../../i18n/context';

interface StatusAreaProps {
  state: ViewState;
  send: SendMessage;
  loadMoreButton: Ref<HTMLButtonElement>;
  retryButton: Ref<HTMLButtonElement>;
  listEnd: Ref<HTMLSpanElement>;
  onViewAll: () => void;
  onRetry: () => void;
}

export function StatusArea({
  state,
  send,
  loadMoreButton,
  retryButton,
  listEnd,
  onViewAll,
  onRetry,
}: StatusAreaProps) {
  const { t } = useStrings();
  const missing = state.scope === 'current' && !state.hasWorkspace;
  return (
    <>
      <section id="empty" hidden={state.busy || Boolean(state.error) || state.count > 0}>
        <p id="empty-title">
          {t(missing ? 'emptyWorkspaceTitle' : state.search ? 'emptySearchTitle' : 'emptyTitle')}
        </p>
        <p id="empty-detail">
          {t(
            missing
              ? 'emptyWorkspaceDetail'
              : state.search
                ? 'emptySearchDetail'
                : state.scope === 'current'
                  ? 'emptyCurrentDetail'
                  : 'emptyAllDetail',
          )}
        </p>
        <button
          id="empty-action"
          type="button"
          hidden={state.scope !== 'current'}
          onClick={onViewAll}
        >
          {t('viewAll')}
        </button>
      </section>
      <div id="error" role="alert" hidden={!state.error}>
        <p id="error-text">{state.error}</p>
        <button id="retry" ref={retryButton} type="button" onClick={onRetry}>
          {t('retry')}
        </button>
      </div>
      <footer>
        <button
          id="more"
          ref={loadMoreButton}
          type="button"
          hidden={!state.hasMore || Boolean(state.error)}
          aria-disabled={state.busy}
          onClick={() => {
            if (!state.busy) send({ type: 'more' });
          }}
        >
          {t(state.busy ? 'loading' : 'more')}
        </button>
        <span id="footer" ref={listEnd} tabIndex={-1}>
          {state.count ? t('footer') : ''}
        </span>
      </footer>
    </>
  );
}

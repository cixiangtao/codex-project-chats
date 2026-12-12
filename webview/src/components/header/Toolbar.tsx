import type { Ref } from 'react';

import type { ViewState } from '../../../../src/protocol';
import type { SendMessage } from '../../host/types';
import { useStrings } from '../../i18n/context';

interface ToolbarProps {
  state: ViewState;
  send: SendMessage;
  refreshButton: Ref<HTMLButtonElement>;
}

export function Toolbar({ state, send, refreshButton }: ToolbarProps) {
  const { t } = useStrings();
  const count = (kind: 'projects' | 'loaded' | 'chats', value: number) =>
    t(`${kind}${value === 1 ? 'One' : 'Other'}`, { count: value });
  return (
    <div className="summary">
      <span id="summary" role="status" aria-live="polite">
        {state.busy
          ? t('reading')
          : `${count('projects', state.groups.length)} · ${count(state.hasMore ? 'loaded' : 'chats', state.count)}`}
      </span>
      <button
        id="refresh"
        ref={refreshButton}
        className="icon"
        type="button"
        aria-disabled={state.busy}
        title={t('refresh')}
        aria-label={t('refresh')}
        onClick={() => {
          if (!state.busy) send({ type: 'refresh' });
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13 5a5.4 5.4 0 1 0 .1 5M13 1.8V5H9.8" />
        </svg>
      </button>
    </div>
  );
}

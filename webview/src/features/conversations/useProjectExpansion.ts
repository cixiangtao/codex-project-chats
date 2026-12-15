import { useCallback, useEffect, useState } from 'react';

import type { ProjectGroup, Scope } from '../../../../src/model';
import type { ExpansionState, WebviewApi } from '../../host/types';

/** Recover usable preferences even when stored state predates the current schema. */
function readExpansionState(value: unknown): ExpansionState {
  const record = value && typeof value === 'object' ? value : {};
  const strings = (list: unknown): string[] =>
    Array.isArray(list)
      ? [...new Set(list.filter((item): item is string => typeof item === 'string'))]
      : [];
  return {
    collapsed: strings('collapsed' in record ? record.collapsed : undefined),
    expanded: strings('expanded' in record ? record.expanded : undefined),
  };
}

/** Search expands results temporarily without replacing the user's saved preferences. */
export function useProjectExpansion(host: WebviewApi, search: string) {
  const [preferences, setPreferences] = useState(() => readExpansionState(host.getState()));
  const [searchExpansion, setSearchExpansion] = useState(() => ({
    search,
    collapsed: new Set<string>(),
  }));
  // The list stays mounted even when the host clears its groups during a refresh.
  if (searchExpansion.search !== search) setSearchExpansion({ search, collapsed: new Set() });
  useEffect(() => {
    host.setState(preferences);
  }, [preferences, host]);
  const setOpen = useCallback(
    (key: string, open: boolean) => {
      if (search) {
        setSearchExpansion((previous) => {
          const collapsed = new Set(previous.collapsed);
          if (open) collapsed.delete(key);
          else collapsed.add(key);
          return { search, collapsed };
        });
        return;
      }
      setPreferences((previous) => ({
        collapsed: open
          ? previous.collapsed.filter((value) => value !== key)
          : [...new Set([...previous.collapsed, key])],
        expanded: open
          ? [...new Set([...previous.expanded, key])]
          : previous.expanded.filter((value) => value !== key),
      }));
    },
    [search],
  );
  const isOpen = (group: ProjectGroup, scope: Scope) =>
    search
      ? !searchExpansion.collapsed.has(group.key)
      : !preferences.collapsed.includes(group.key) &&
        (scope === 'current' || group.current || preferences.expanded.includes(group.key));
  return { isOpen, setOpen };
}

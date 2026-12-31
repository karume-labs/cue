import { createContext, type ReactNode, useContext, useMemo } from "react";

interface SettingsSearchFilter {
  active: boolean;
  matchedIds: ReadonlySet<string>;
}

const NO_MATCHES = new Set<string>();
const SettingsSearchContext = createContext<SettingsSearchFilter>({
  active: false,
  matchedIds: NO_MATCHES,
});

interface SettingsSearchProviderProps {
  active: boolean;
  ids: string[];
  children: ReactNode;
}

// Holds the current Settings search filter for every row on the screen.
export const SettingsSearchProvider = ({
  active,
  ids,
  children,
}: SettingsSearchProviderProps) => {
  const value = useMemo(
    () => ({ active, matchedIds: new Set(ids) }),
    [active, ids],
  );
  return (
    <SettingsSearchContext.Provider value={value}>
      {children}
    </SettingsSearchContext.Provider>
  );
};

interface SettingsSearchItemProps {
  id: string;
  children: ReactNode;
}

// One searchable setting row. With no search text it always shows.
export const SettingsSearchItem = ({
  id,
  children,
}: SettingsSearchItemProps) => {
  const { active, matchedIds } = useContext(SettingsSearchContext);
  if (active && !matchedIds.has(id)) return null;
  return <>{children}</>;
};

interface SettingsSearchGroupProps {
  ids: string[];
  children: ReactNode;
}

// A section heading and its card. The whole group leaves when none of its rows
// match the current search.
export const SettingsSearchGroup = ({
  ids,
  children,
}: SettingsSearchGroupProps) => {
  const { active, matchedIds } = useContext(SettingsSearchContext);
  if (active && !ids.some((id) => matchedIds.has(id))) return null;
  return <>{children}</>;
};

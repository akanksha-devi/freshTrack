import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import useAuth from '../hooks/useAuth.js';
import * as householdService from '../services/householdService.js';
import { householdStorage, setHouseholdLostHandler } from '../services/api.js';

export const HouseholdContext = createContext(null);

/**
 * Tracks the user's households and which pantry is active (personal = no household id).
 * The choice is remembered across reloads. It is only a preference: the server re-checks
 * membership on every request, and falls back here if the household is no longer accessible.
 */
export function HouseholdProvider({ children }) {
  const { status } = useAuth();
  const [households, setHouseholds] = useState([]);
  const [activeId, setActiveId] = useState(() => householdStorage.get());
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const list = await householdService.list();
    setHouseholds(list);
    // If the remembered household is gone (removed, or another account), fall back to personal.
    setActiveId((current) => {
      if (current && !list.some((h) => h.id === current)) {
        householdStorage.clear();
        return null;
      }
      return current;
    });
    return list;
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      setLoading(true);
      refresh().catch(() => {}).finally(() => setLoading(false));
    } else if (status === 'unauthenticated') {
      setHouseholds([]);
      setActiveId(null);
      householdStorage.clear();
    }
  }, [status, refresh]);

  useEffect(() => {
    setHouseholdLostHandler(() => {
      householdStorage.clear();
      setActiveId(null);
      refresh().catch(() => {});
    });
  }, [refresh]);

  const setActive = useCallback((id) => {
    if (id) householdStorage.set(id);
    else householdStorage.clear();
    setActiveId(id || null);
  }, []);

  const value = useMemo(() => {
    const activeHousehold = households.find((h) => h.id === activeId) || null;
    // While a remembered household is still loading, assume read-only (fail closed). Personal pantry = owner.
    const role = activeId ? activeHousehold?.myRole ?? 'viewer' : 'owner';
    return { households, activeId, activeHousehold, role, canWrite: role !== 'viewer', loading, setActive, refresh };
  }, [households, activeId, loading, setActive, refresh]);

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}

import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, errorText } from "./api";

/**
 * Stale-while-revalidate GET: shows the copy saved on the phone at once (works
 * with no signal), then refreshes from the server. Cache keys include the shop,
 * since each shop has its own data. An error shows only when nothing is cached.
 */
const memory = new Map<string, unknown>();

export function useCachedGet<T>(path: string | null, cacheKey: string) {
  const [data, setData] = useState<T | null>((memory.get(cacheKey) as T | undefined) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const hasData = useRef(memory.has(cacheKey));

  const refresh = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      const fresh = await api.get<T>(path);
      memory.set(cacheKey, fresh);
      hasData.current = true;
      setData(fresh);
      setError(null);
      AsyncStorage.setItem(`lgy.cache.${cacheKey}`, JSON.stringify(fresh)).catch(() => undefined);
    } catch (e) {
      if (!hasData.current) setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [path, cacheKey]);

  useEffect(() => {
    let alive = true;
    hasData.current = memory.has(cacheKey);
    setData((memory.get(cacheKey) as T | undefined) ?? null);
    setError(null);
    if (!memory.has(cacheKey)) {
      AsyncStorage.getItem(`lgy.cache.${cacheKey}`)
        .then((raw) => {
          if (!alive || !raw || memory.has(cacheKey)) return;
          const saved = JSON.parse(raw) as T;
          memory.set(cacheKey, saved);
          hasData.current = true;
          setData(saved);
        })
        .catch(() => undefined);
    }
    refresh();
    return () => {
      alive = false;
    };
  }, [cacheKey, refresh]);

  return { data, error, loading, refresh };
}

/** Drop cached copies after a write that changes them (e.g. stock after a sale). */
export function invalidate(prefix: string) {
  for (const k of [...memory.keys()]) if (k.startsWith(prefix)) memory.delete(k);
}

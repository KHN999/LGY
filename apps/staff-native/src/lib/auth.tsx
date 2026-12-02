import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, loadSession, setShop as saveShop, setToken } from "./api";
import { unregisterPush } from "./push";
import type { ShopInfo, ShopState, User } from "./types";

interface AuthValue {
  user: User | null;
  /** Still reading the saved login from the phone. */
  loading: boolean;
  shop: string;
  shops: ShopInfo[];
  shopName: string;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  switchShop: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [shop, setShopState] = useState("main");
  const [shops, setShops] = useState<ShopInfo[]>([]);

  const loadShops = useCallback(async () => {
    try {
      const s = await api.get<ShopState>("/shop");
      setShops(s.shops);
      setShopState(s.shop);
    } catch {
      /* keep what we have */
    }
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await loadSession();
      if (saved.shop) setShopState(saved.shop);
      if (saved.token) {
        try {
          const r = await api.get<{ user: User }>("/auth/me");
          setUser(r.user);
          await loadShops();
        } catch (e) {
          // Only a rejected token logs out; no signal keeps the saved login.
          if ((e as { status?: number }).status === 401) await setToken(null);
        }
      }
      setLoading(false);
    })();
  }, [loadShops]);

  async function login(username: string, password: string) {
    const r = await api.post<{ user: User; token: string }>("/auth/login", { username, password });
    await setToken(r.token);
    setUser(r.user);
    await loadShops();
  }

  async function logout() {
    await unregisterPush();
    try {
      await api.post("/auth/logout");
    } catch {
      /* offline or already gone */
    }
    await setToken(null);
    setUser(null);
  }

  async function switchShop(id: string) {
    await saveShop(id);
    setShopState(id);
  }

  const shopName = shops.find((s) => s.key === shop)?.name ?? shop;

  return (
    <AuthContext.Provider value={{ user, loading, shop, shops, shopName, login, logout, switchShop }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

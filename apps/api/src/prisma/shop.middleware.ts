import type { NextFunction, Request, Response } from "express";
import { isShopId, SHOP_COOKIE, shopStorage } from "./shop-context";

/**
 * Reads the `lgy_shop` cookie (web) or the `x-lgy-shop` header (Android app,
 * which has no cookie jar) and runs the rest of the request inside the
 * shop's AsyncLocalStorage context, so PrismaService routes every query to the
 * matching schema. Must run after cookie-parser. Defaults to the real `main`
 * shop when the cookie is missing or invalid.
 */
export function shopMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers["x-lgy-shop"];
  const raw =
    (typeof header === "string" ? header : undefined) ??
    (req as Request & { cookies?: Record<string, string> }).cookies?.[SHOP_COOKIE];
  const shop = isShopId(raw) ? raw : "main";
  shopStorage.run(shop, () => next());
}

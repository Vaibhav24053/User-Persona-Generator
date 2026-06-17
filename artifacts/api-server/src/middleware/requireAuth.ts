import { type Request, type Response, type NextFunction } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authCookie = req.signedCookies["auth"];
  if (authCookie !== "ok") {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

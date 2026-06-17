import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

router.post("/auth", (req: Request, res: Response) => {
  const { password } = req.body as { password?: string };
  const sitePassword = process.env["SITE_PASSWORD"];

  if (!sitePassword) {
    res.status(500).json({ error: "SITE_PASSWORD is not configured" });
    return;
  }

  if (!password || password !== sitePassword) {
    res.status(401).json({ error: "Incorrect password" });
    return;
  }

  res.cookie("auth", "ok", {
    signed: true,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
  });

  res.json({ ok: true });
});

router.post("/auth/logout", (_req: Request, res: Response) => {
  res.clearCookie("auth");
  res.json({ ok: true });
});

export default router;

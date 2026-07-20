import type { Response } from "express";

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ success: true, data });
}

export function fail(res: Response, error: string, status = 400) {
  return res.status(status).json({ success: false, error });
}

export function fromError(res: Response, error: unknown, status = 500) {
  const message =
    error instanceof Error ? error.message : "Internal server error";
  return fail(res, message, status);
}

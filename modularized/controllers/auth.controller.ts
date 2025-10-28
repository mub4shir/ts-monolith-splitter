import express, { Request, Response } from "express";
import { db } from "./db";
import { log } from "./logger";

/**
 * @tags Auth
 * @route POST /login
 */
export async function loginController(req: Request, res: Response) {
  const { email, password } = req.body;
  const token = await authServiceLogin(email, password);
  res.json({ token });
}

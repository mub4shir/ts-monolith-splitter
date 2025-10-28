import express, { Request, Response } from "express";
import { db } from "./db";
import { log } from "./logger";

/**
 * @tags Auth
 */
export async function authServiceLogin(email: string, password: string) {
  if (!email || !password) throw new Error("Missing credentials");
  return "fake-jwt-token";
}

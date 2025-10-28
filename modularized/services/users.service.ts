import express, { Request, Response } from "express";
import { db } from "./db";
import { log } from "./logger";

/**
 * @tags Users
 * Handles user registration logic.
 */
export async function userServiceCreate(data: { name: string; email: string }) {
  if (!data.email.includes("@")) throw new Error("Invalid email");
  const user = await db.user.create({ data });
  return user;
}

/**
 * @tags Users
 * Fetches user data from the database.
 */
export async function userServiceFindById(id: number) {
  return db.user.findUnique({ where: { id } });
}

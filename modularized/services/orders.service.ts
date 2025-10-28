import express, { Request, Response } from "express";
import { db } from "./db";
import { log } from "./logger";

/**
 * @tags Orders
 */
export async function orderServiceCreate(data: {
  userId: number;
  amount: number;
}) {
  if (data.amount <= 0) throw new Error("Amount must be greater than zero");
  return db.order.create({ data });
}

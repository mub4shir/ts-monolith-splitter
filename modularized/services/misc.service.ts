import express, { Request, Response } from "express";
import { db } from "./db";
import { log } from "./logger";

function randomDelay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

/**
 * @tags Orders
 */
export const orderServiceFindAll = async () => {
  return db.order.findMany();
};

/**
 * @tags Auth
 */
export const authServiceLogout = async (token: string) => {
  log.info("Logging out:", token);
  return true;
};

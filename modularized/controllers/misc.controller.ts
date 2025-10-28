import express, { Request, Response } from "express";
import { db } from "./db";
import { log } from "./logger";

/**
 * @openapi
 * /users:
 *   get:
 *     tags:
 *       - Users
 *     summary: Get all users
 */
export async function getUsersController(req: Request, res: Response) {
  try {
    const users = await db.user.findMany();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
}

/**
 * @openapi
 * /orders:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get all orders
 */
export async function getOrdersController(req: Request, res: Response) {
  const orders = await db.order.findMany();
  res.json(orders);
}

/**
 * @swagger
 * @route POST /users
 * @tags Users
 */
export const createUserController = async (req: Request, res: Response) => {
  try {
    const user = await userServiceCreate(req.body);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
};

/**
 * @route POST /orders
 * @tags Orders
 */
export const createOrderController = async (req: Request, res: Response) => {
  try {
    const order = await orderServiceCreate(req.body);
    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
};

/**
 * @tags Analytics
 * @openapi
 * /analytics:
 *   get:
 *     summary: Retrieve dashboard metrics
 */
export const getDashboardController = async (req: Request, res: Response) => {
  const metrics = await analyticsServiceCompute();
  res.json(metrics);
};

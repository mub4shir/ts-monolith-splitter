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
 * @tags Orders
 */
export async function orderServiceCreate(data: {
  userId: number;
  amount: number;
}) {
  if (data.amount <= 0) throw new Error("Amount must be greater than zero");
  return db.order.create({ data });
}

/**
 * @tags Orders
 */
export const orderServiceFindAll = async () => {
  return db.order.findMany();
};

/**
 * @tags Auth
 * @route POST /login
 */
export async function loginController(req: Request, res: Response) {
  const { email, password } = req.body;
  const token = await authServiceLogin(email, password);
  res.json({ token });
}

/**
 * @tags Auth
 */
export async function authServiceLogin(email: string, password: string) {
  if (!email || !password) throw new Error("Missing credentials");
  return "fake-jwt-token";
}

/**
 * @tags Auth
 */
export const authServiceLogout = async (token: string) => {
  log.info("Logging out:", token);
  return true;
};

// --- random helper code mixed in ---
interface UserDTO {
  name: string;
  email: string;
}

const HELPER_CONSTANT = "APP_CONST";

function randomDelay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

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

/**
 * @tags Analytics
 */
export async function analyticsServiceCompute() {
  await randomDelay(100);
  return { users: 1000, orders: 450, uptime: "99.9%" };
}

/**
 * Unrelated service not tagged properly
 */
export async function orphanUtilityService() {
  return { now: new Date().toISOString() };
}

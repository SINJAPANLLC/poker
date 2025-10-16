import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertUserSchema } from "@shared/schema";
import bcrypt from "bcryptjs";

export async function registerRoutes(app: Express): Promise<Server> {
  const createGameSchema = z.object({
    playerCount: z.number().min(2).max(9).optional().default(2),
    userId: z.string().optional()
  });

  app.post('/api/game', async (req, res) => {
    try {
      const { playerCount, userId } = createGameSchema.parse(req.body);
      const game = await storage.createGame(playerCount, userId);
      res.json(game);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/game/:id', async (req, res) => {
    try {
      const game = await storage.getGame(req.params.id);
      if (!game) {
        return res.status(404).json({ message: 'Game not found' });
      }
      res.json(game);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const actionSchema = z.object({
    playerId: z.string(),
    action: z.enum(['fold', 'call', 'raise', 'check']),
    raiseAmount: z.number().optional()
  });

  app.post('/api/game/:id/action', async (req, res) => {
    try {
      const { playerId, action, raiseAmount } = actionSchema.parse(req.body);
      const game = await storage.playerAction(req.params.id, playerId, action, raiseAmount);
      res.json(game);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/games', async (req, res) => {
    try {
      const games = await storage.getAllGames();
      res.json(games);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);
      
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: 'ユーザー名は既に使用されています' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ username, password: hashedPassword });
      res.json({ id: user.id, username: user.username, chips: user.chips });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: 'ユーザー名またはパスワードが正しくありません' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'ユーザー名またはパスワードが正しくありません' });
      }

      res.json({ id: user.id, username: user.username, chips: user.chips });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/user/:id', async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: 'ユーザーが見つかりません' });
      }
      res.json({ id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, chips: user.chips });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch('/api/user/:id/chips', async (req, res) => {
    try {
      const { chips } = z.object({ chips: z.number() }).parse(req.body);
      const user = await storage.updateUserChips(req.params.id, chips);
      res.json({ id: user.id, username: user.username, chips: user.chips });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch('/api/user/:id/profile', async (req, res) => {
    try {
      const { displayName, avatar } = z.object({ 
        displayName: z.string().nullable().optional(),
        avatar: z.string().nullable().optional()
      }).parse(req.body);
      const user = await storage.updateUserProfile(req.params.id, displayName, avatar);
      res.json({ id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, chips: user.chips });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}

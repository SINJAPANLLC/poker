import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const createGameSchema = z.object({
    playerCount: z.number().min(2).max(9).optional().default(2)
  });

  app.post('/api/game', async (req, res) => {
    try {
      const { playerCount } = createGameSchema.parse(req.body);
      const game = await storage.createGame(playerCount);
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

  const httpServer = createServer(app);

  return httpServer;
}

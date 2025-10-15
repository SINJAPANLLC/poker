import { type User, type InsertUser, type GameState, type PlayerAction, type Player } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createGame(): Promise<GameState>;
  getGame(id: string): Promise<GameState | undefined>;
  updateGame(id: string, game: GameState): Promise<GameState>;
  playerAction(gameId: string, playerId: string, action: PlayerAction, raiseAmount?: number): Promise<GameState>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private games: Map<string, GameState>;

  constructor() {
    this.users = new Map();
    this.games = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createGame(): Promise<GameState> {
    const id = randomUUID();
    const game: GameState = {
      id,
      players: [
        {
          id: '1',
          name: 'あなた',
          chips: 1000,
          hand: [],
          currentBet: 0,
          folded: false,
          isDealer: true
        },
        {
          id: '2',
          name: 'AI',
          chips: 1000,
          hand: [],
          currentBet: 0,
          folded: false,
          isDealer: false
        }
      ],
      communityCards: [],
      pot: 0,
      currentBet: 0,
      phase: 'betting',
      deck: this.createDeck(),
      currentPlayerIndex: 0
    };
    
    this.dealCards(game);
    this.games.set(id, game);
    return game;
  }

  async getGame(id: string): Promise<GameState | undefined> {
    return this.games.get(id);
  }

  async updateGame(id: string, game: GameState): Promise<GameState> {
    this.games.set(id, game);
    return game;
  }

  async playerAction(gameId: string, playerId: string, action: PlayerAction, raiseAmount?: number): Promise<GameState> {
    const game = this.games.get(gameId);
    if (!game) throw new Error('Game not found');

    const player = game.players.find(p => p.id === playerId);
    if (!player) throw new Error('Player not found');

    this.executeAction(game, player, action, raiseAmount);

    const activePlayers = game.players.filter(p => !p.folded);
    if (activePlayers.length === 1) {
      const winner = activePlayers[0];
      winner.chips += game.pot;
      game.pot = 0;
      game.phase = 'showdown';
      this.games.set(gameId, game);
      return game;
    }

    if (activePlayers.filter(p => p.currentBet === game.currentBet).length === activePlayers.length) {
      this.advancePhase(game);
    }

    if (playerId === '1' && !game.players.find(p => p.id === '2')?.folded && game.phase !== 'showdown') {
      const aiPlayer = game.players.find(p => p.id === '2')!;
      const aiAction = this.getAIAction(game, aiPlayer);
      this.executeAction(game, aiPlayer, aiAction.action, aiAction.raiseAmount);

      const activePlayersAfterAI = game.players.filter(p => !p.folded);
      if (activePlayersAfterAI.length === 1) {
        const winner = activePlayersAfterAI[0];
        winner.chips += game.pot;
        game.pot = 0;
        game.phase = 'showdown';
      } else if (activePlayersAfterAI.filter(p => p.currentBet === game.currentBet).length === activePlayersAfterAI.length) {
        this.advancePhase(game);
      }
    }

    this.games.set(gameId, game);
    return game;
  }

  private executeAction(game: GameState, player: Player, action: PlayerAction, raiseAmount?: number) {
    switch (action) {
      case 'fold':
        player.folded = true;
        break;
      case 'call':
        const callAmount = game.currentBet - player.currentBet;
        player.chips -= callAmount;
        player.currentBet = game.currentBet;
        game.pot += callAmount;
        break;
      case 'raise':
        if (raiseAmount) {
          const totalBet = game.currentBet + raiseAmount;
          const betAmount = totalBet - player.currentBet;
          player.chips -= betAmount;
          player.currentBet = totalBet;
          game.currentBet = totalBet;
          game.pot += betAmount;
        }
        break;
      case 'check':
        break;
    }
  }

  private getAIAction(game: GameState, aiPlayer: Player): { action: PlayerAction, raiseAmount?: number } {
    const random = Math.random();
    
    if (game.currentBet === 0 || aiPlayer.currentBet === game.currentBet) {
      if (random < 0.3) {
        return { action: 'raise', raiseAmount: 20 };
      } else {
        return { action: 'check' };
      }
    } else {
      if (random < 0.2) {
        return { action: 'fold' };
      } else if (random < 0.7) {
        return { action: 'call' };
      } else {
        return { action: 'raise', raiseAmount: 30 };
      }
    }
  }

  private createDeck() {
    const suits: Array<'hearts' | 'diamonds' | 'clubs' | 'spades'> = ['hearts', 'diamonds', 'clubs', 'spades'];
    const ranks: Array<'2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A'> = 
      ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const deck = [];
    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({ suit, rank });
      }
    }
    return this.shuffleDeck(deck);
  }

  private shuffleDeck<T>(deck: T[]): T[] {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private dealCards(game: GameState) {
    for (const player of game.players) {
      player.hand = [game.deck.pop()!, game.deck.pop()!];
    }
  }

  private advancePhase(game: GameState) {
    game.players.forEach(p => p.currentBet = 0);
    game.currentBet = 0;

    switch (game.phase) {
      case 'betting':
        game.communityCards = [game.deck.pop()!, game.deck.pop()!, game.deck.pop()!];
        game.phase = 'flop';
        break;
      case 'flop':
        game.communityCards.push(game.deck.pop()!);
        game.phase = 'turn';
        break;
      case 'turn':
        game.communityCards.push(game.deck.pop()!);
        game.phase = 'river';
        break;
      case 'river':
        game.phase = 'showdown';
        break;
    }
  }
}

export const storage = new MemStorage();

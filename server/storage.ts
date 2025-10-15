import { type User, type InsertUser, type GameState, type PlayerAction, type Player, type Card } from "@shared/schema";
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

    if (playerId === '1' && !game.players.find(p => p.id === '2')?.folded && game.phase !== 'showdown') {
      const aiPlayer = game.players.find(p => p.id === '2')!;
      
      if (aiPlayer.currentBet < game.currentBet) {
        const aiAction = this.getAIAction(game, aiPlayer);
        this.executeAction(game, aiPlayer, aiAction.action, aiAction.raiseAmount);

        const activePlayersAfterAI = game.players.filter(p => !p.folded);
        if (activePlayersAfterAI.length === 1) {
          const winner = activePlayersAfterAI[0];
          winner.chips += game.pot;
          game.pot = 0;
          game.phase = 'showdown';
          this.games.set(gameId, game);
          return game;
        }

        const allMatchedAfterAI = activePlayersAfterAI.every(p => p.currentBet === game.currentBet);
        if (allMatchedAfterAI && aiAction.action !== 'raise') {
          if (game.phase === 'river') {
            this.resolveShowdown(game);
          } else {
            this.advancePhase(game);
          }
        }
      } else if (activePlayers.every(p => p.currentBet === game.currentBet)) {
        if (game.phase === 'river') {
          this.resolveShowdown(game);
        } else {
          this.advancePhase(game);
        }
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
        const callAmount = Math.min(game.currentBet - player.currentBet, player.chips);
        player.chips -= callAmount;
        player.currentBet += callAmount;
        game.pot += callAmount;
        break;
      case 'raise':
        if (raiseAmount) {
          const totalBet = game.currentBet + raiseAmount;
          const betAmount = Math.min(totalBet - player.currentBet, player.chips);
          player.chips -= betAmount;
          player.currentBet += betAmount;
          game.currentBet = player.currentBet;
          game.pot += betAmount;
        }
        break;
      case 'check':
        break;
    }
  }

  private resolveShowdown(game: GameState) {
    const player1 = game.players[0];
    const player2 = game.players[1];
    
    const hand1Value = this.evaluateHand(player1.hand, game.communityCards);
    const hand2Value = this.evaluateHand(player2.hand, game.communityCards);

    if (hand1Value > hand2Value) {
      player1.chips += game.pot;
    } else if (hand2Value > hand1Value) {
      player2.chips += game.pot;
    } else {
      const splitPot = Math.floor(game.pot / 2);
      player1.chips += splitPot;
      player2.chips += game.pot - splitPot;
    }

    game.pot = 0;
    game.phase = 'showdown';
  }

  private evaluateHand(hand: Card[], communityCards: Card[]): number {
    const allCards = [...hand, ...communityCards];
    const rankValues: { [key: string]: number } = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
    };
    
    const ranks = allCards.map(c => rankValues[c.rank]).sort((a, b) => b - a);
    const suits = allCards.map(c => c.suit);
    const highCard = Math.max(...ranks);
    
    const rankCounts = new Map<number, number>();
    ranks.forEach(rank => {
      rankCounts.set(rank, (rankCounts.get(rank) || 0) + 1);
    });

    const suitCounts = new Map<string, number>();
    suits.forEach(suit => {
      suitCounts.set(suit, (suitCounts.get(suit) || 0) + 1);
    });

    const isFlush = Array.from(suitCounts.values()).some(count => count >= 5);
    
    const isStraight = this.checkStraight(ranks);
    
    const hasPair = Array.from(rankCounts.values()).some(count => count >= 2);
    const hasTwoPair = Array.from(rankCounts.values()).filter(count => count >= 2).length >= 2;
    const hasThreeOfKind = Array.from(rankCounts.values()).some(count => count >= 3);
    const hasFourOfKind = Array.from(rankCounts.values()).some(count => count >= 4);
    const isFullHouse = hasThreeOfKind && hasPair;

    if (isStraight && isFlush) return 9000 + highCard;
    if (hasFourOfKind) return 8000 + highCard;
    if (isFullHouse) return 7000 + highCard;
    if (isFlush) return 6000 + highCard;
    if (isStraight) return 5000 + highCard;
    if (hasThreeOfKind) return 4000 + highCard;
    if (hasTwoPair) return 3000 + highCard;
    if (hasPair) return 2000 + highCard;
    return highCard;
  }

  private checkStraight(ranks: number[]): boolean {
    const uniqueRanks = Array.from(new Set(ranks)).sort((a, b) => b - a);
    
    for (let i = 0; i <= uniqueRanks.length - 5; i++) {
      if (uniqueRanks[i] - uniqueRanks[i + 4] === 4) {
        return true;
      }
    }
    
    if (uniqueRanks.includes(14) && uniqueRanks.includes(5) && uniqueRanks.includes(4) && 
        uniqueRanks.includes(3) && uniqueRanks.includes(2)) {
      return true;
    }
    
    return false;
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

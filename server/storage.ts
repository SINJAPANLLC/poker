import { type User, type InsertUser, type GameState, type PlayerAction, type Player, type Card, users, games } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserChips(id: string, chips: number): Promise<User>;
  updateUserProfile(id: string, displayName?: string | null, avatar?: string | null): Promise<User>;
  
  createGame(playerCount?: number, userId?: string): Promise<GameState>;
  getGame(id: string): Promise<GameState | undefined>;
  updateGame(id: string, game: GameState): Promise<GameState>;
  playerAction(gameId: string, playerId: string, action: PlayerAction, raiseAmount?: number): Promise<GameState>;
  getAllGames(): Promise<GameState[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserChips(id: string, chips: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ chips })
      .where(eq(users.id, id))
      .returning();
    if (!user) throw new Error('User not found');
    return user;
  }

  async updateUserProfile(id: string, displayName?: string | null, avatar?: string | null): Promise<User> {
    const updateData: { displayName?: string | null; avatar?: string | null } = {};
    if (displayName !== undefined) updateData.displayName = displayName;
    if (avatar !== undefined) updateData.avatar = avatar;

    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    if (!user) throw new Error('User not found');
    return user;
  }

  async createGame(playerCount: number = 2, userId?: string): Promise<GameState> {
    const id = randomUUID();
    const count = Math.min(Math.max(playerCount, 2), 9);
    
    const smallBlind = 50;
    const bigBlind = 100;
    const initialStack = 10000;
    
    let userChips = initialStack;
    if (userId) {
      const user = await this.getUser(userId);
      if (user) {
        userChips = user.chips;
      }
    }
    
    const players: Player[] = [];
    const dealerIndex = Math.floor(Math.random() * count);
    const sbIndex = (dealerIndex + 1) % count;
    const bbIndex = (dealerIndex + 2) % count;
    
    for (let i = 0; i < count; i++) {
      players.push({
        id: String(i + 1),
        name: i === 0 ? 'あなた' : `AI ${i}`,
        chips: i === 0 ? userChips : initialStack,
        hand: [],
        currentBet: 0,
        folded: false,
        isDealer: i === dealerIndex,
        isSmallBlind: i === sbIndex,
        isBigBlind: i === bbIndex
      });
    }
    
    const game: GameState = {
      id,
      players,
      communityCards: [],
      pot: 0,
      currentBet: 0,
      phase: 'betting',
      deck: this.createDeck(),
      currentPlayerIndex: (bbIndex + 1) % count, // プリフロップはBBの次から開始（UTG）
      userId,
      smallBlind,
      bigBlind,
      rakePercentage: 5,
      rakeCap: 200
    };
    
    const sbPlayer = players[sbIndex];
    const bbPlayer = players[bbIndex];
    
    const sbAmount = Math.min(smallBlind, sbPlayer.chips);
    sbPlayer.chips -= sbAmount;
    sbPlayer.currentBet = sbAmount;
    game.pot += sbAmount;
    
    const bbAmount = Math.min(bigBlind, bbPlayer.chips);
    bbPlayer.chips -= bbAmount;
    bbPlayer.currentBet = bbAmount;
    game.pot += bbAmount;
    game.currentBet = bbAmount;
    
    this.dealCards(game);
    
    await db.insert(games).values({
      id,
      gameState: game,
      isCompleted: false,
    });
    
    return game;
  }

  async getGame(id: string): Promise<GameState | undefined> {
    const [game] = await db.select().from(games).where(eq(games.id, id));
    if (!game) return undefined;
    return game.gameState as GameState;
  }

  async updateGame(id: string, game: GameState): Promise<GameState> {
    await db
      .update(games)
      .set({ gameState: game, isCompleted: game.phase === 'showdown' })
      .where(eq(games.id, id));
    return game;
  }

  async getAllGames(): Promise<GameState[]> {
    const allGames = await db.select().from(games);
    return allGames.map(g => g.gameState as GameState);
  }

  async playerAction(gameId: string, playerId: string, action: PlayerAction, raiseAmount?: number): Promise<GameState> {
    const gameData = await this.getGame(gameId);
    if (!gameData) throw new Error('Game not found');

    const game = gameData;
    const player = game.players.find(p => p.id === playerId);
    if (!player) throw new Error('Player not found');

    this.executeAction(game, player, action, raiseAmount);
    
    // アクション後、currentPlayerIndexを次のアクティブプレイヤーに進める
    game.currentPlayerIndex = this.getNextActivePlayerIndex(game, game.currentPlayerIndex);

    const activePlayers = game.players.filter(p => !p.folded);
    if (activePlayers.length === 1) {
      const winner = activePlayers[0];
      const rake = this.calculateRake(game.pot, game.rakePercentage, game.rakeCap);
      const netPot = game.pot - rake;
      winner.chips += netPot;
      game.pot = 0;
      game.winnerId = winner.id;
      game.phase = 'showdown';
      await this.updateGame(gameId, game);
      return game;
    }

    const humanPlayer = game.players.find(p => p.id === '1');
    const humanFolded = humanPlayer?.folded || false;

    if (game.phase !== 'showdown') {
      this.playAIRounds(game);
    }

    await this.updateGame(gameId, game);
    return game;
  }

  private playAIRounds(game: GameState) {
    const humanPlayer = game.players.find(p => p.id === '1');
    const humanFolded = humanPlayer?.folded || false;

    while (game.phase !== 'showdown') {
      const activePlayers = game.players.filter(p => !p.folded);
      
      if (activePlayers.length === 1) {
        const winner = activePlayers[0];
        const rake = this.calculateRake(game.pot, game.rakePercentage, game.rakeCap);
        const netPot = game.pot - rake;
        winner.chips += netPot;
        game.pot = 0;
        game.winnerId = winner.id;
        game.phase = 'showdown';
        return;
      }

      const aiPlayers = game.players.filter(p => p.id !== '1' && !p.folded);
      const needsAction = aiPlayers.some(ai => ai.currentBet < game.currentBet);
      
      if (!needsAction) {
        const allMatched = activePlayers.every(p => p.currentBet === game.currentBet);
        if (allMatched) {
          if (game.phase === 'river') {
            this.resolveShowdown(game);
            return;
          } else {
            this.advancePhase(game);
            if (humanFolded) {
              continue;
            } else {
              return;
            }
          }
        } else {
          return;
        }
      } else {
        let raiseHappened = false;
        for (const aiPlayer of aiPlayers) {
          if (aiPlayer.currentBet < game.currentBet && !aiPlayer.folded) {
            const aiAction = this.getAIAction(game, aiPlayer);
            this.executeAction(game, aiPlayer, aiAction.action, aiAction.raiseAmount);
            
            const activeAfterAI = game.players.filter(p => !p.folded);
            if (activeAfterAI.length === 1) {
              const winner = activeAfterAI[0];
              const rake = this.calculateRake(game.pot, game.rakePercentage, game.rakeCap);
              const netPot = game.pot - rake;
              winner.chips += netPot;
              game.pot = 0;
              game.winnerId = winner.id;
              game.phase = 'showdown';
              return;
            }
            
            if (aiAction.action === 'raise') {
              raiseHappened = true;
              break;
            }
          }
        }
        
        if (!raiseHappened && !humanFolded) {
          return;
        }
      }
    }
  }

  private executeAction(game: GameState, player: Player, action: PlayerAction, raiseAmount?: number) {
    player.lastAction = action;
    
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
          // レイズ最小額の検証（最低でもbigBlind以上）
          const minRaise = game.bigBlind || 100;
          const validRaiseAmount = Math.max(raiseAmount, minRaise);
          
          const totalBet = game.currentBet + validRaiseAmount;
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

  private getNextActivePlayerIndex(game: GameState, currentIndex: number): number {
    const totalPlayers = game.players.length;
    for (let i = 1; i <= totalPlayers; i++) {
      const nextIndex = (currentIndex + i) % totalPlayers;
      if (!game.players[nextIndex].folded) {
        return nextIndex;
      }
    }
    return currentIndex; // 全員フォールドの場合（通常は起こらない）
  }

  private calculateRake(pot: number, rakePercentage: number, rakeCap: number): number {
    return Math.min(Math.floor(pot * (rakePercentage / 100)), rakeCap);
  }

  private resolveShowdown(game: GameState) {
    const activePlayers = game.players.filter(p => !p.folded);
    
    const playerValues = activePlayers.map(player => ({
      player,
      value: this.evaluateHand(player.hand, game.communityCards)
    }));

    const maxValue = Math.max(...playerValues.map(pv => pv.value));
    const winners = playerValues.filter(pv => pv.value === maxValue);

    const rake = this.calculateRake(game.pot, game.rakePercentage, game.rakeCap);
    const netPot = game.pot - rake;
    
    const winAmount = Math.floor(netPot / winners.length);
    let remainder = netPot % winners.length;

    winners.forEach((winner, index) => {
      let amount = winAmount;
      if (index === 0 && remainder > 0) {
        amount += remainder;
      }
      winner.player.chips += amount;
    });

    // Set the winner ID (if only one winner)
    if (winners.length === 1) {
      game.winnerId = winners[0].player.id;
      game.winnerHand = this.getHandName(winners[0].value);
    }

    game.pot = 0;
    game.phase = 'showdown';
  }

  private getHandName(value: number): string {
    if (value >= 9000) return 'ストレートフラッシュ';
    if (value >= 8000) return 'フォーカード';
    if (value >= 7000) return 'フルハウス';
    if (value >= 6000) return 'フラッシュ';
    if (value >= 5000) return 'ストレート';
    if (value >= 4000) return 'スリーカード';
    if (value >= 3000) return 'ツーペア';
    if (value >= 2000) return 'ワンペア';
    return 'ハイカード';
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
    const bigBlind = game.bigBlind || 100;
    
    if (game.currentBet === 0 || aiPlayer.currentBet === game.currentBet) {
      if (random < 0.3) {
        return { action: 'raise', raiseAmount: bigBlind }; // 最低bigBlind以上
      } else {
        return { action: 'check' };
      }
    } else {
      if (random < 0.2) {
        return { action: 'fold' };
      } else if (random < 0.7) {
        return { action: 'call' };
      } else {
        return { action: 'raise', raiseAmount: bigBlind * 2 }; // bigBlindの2倍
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

    // フロップ以降はSBから開始（SBがフォールドしていれば次のアクティブプレイヤー）
    const sbIndex = game.players.findIndex(p => p.isSmallBlind);
    if (sbIndex !== -1) {
      let nextPlayerIndex = sbIndex;
      // SBまたは次のアクティブプレイヤーを見つける
      for (let i = 0; i < game.players.length; i++) {
        const index = (sbIndex + i) % game.players.length;
        if (!game.players[index].folded) {
          nextPlayerIndex = index;
          break;
        }
      }
      game.currentPlayerIndex = nextPlayerIndex;
    }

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

export const storage = new DatabaseStorage();

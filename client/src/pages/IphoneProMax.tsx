import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { type GameState, type Card, type PlayerAction, type User as UserType } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Slider } from '@/components/ui/slider';
import { Menu, MessageSquare, History, UserCog, Trophy, Share2, BarChart3, Settings, Book, LogOut, Send, X, User, UserCircle } from 'lucide-react';
import chipIcon from '@assets/chip-icon.png';
import { motion } from 'framer-motion';
import { Link, useParams, useLocation } from 'wouter';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';

const getCardImageUrl = (card: Card) => {
  const rankMap: { [key: string]: string } = {
    'J': 'jack',
    'Q': 'queen',
    'K': 'king',
    'A': 'ace'
  };
  
  const rank = rankMap[card.rank] || card.rank.toLowerCase();
  const suit = card.suit.toLowerCase();
  
  return `https://raw.githubusercontent.com/hayeah/playing-cards-assets/master/png/${rank}_of_${suit}.png`;
};

function CardComponent({ card, large = false, medium = false }: { card: Card, large?: boolean, medium?: boolean }) {
  const sizeClasses = large ? "w-16 h-[88px]" : medium ? "w-14 h-[76px]" : "w-9 h-12";
  
  return (
    <motion.div 
      initial={{ rotateY: 180, opacity: 0 }}
      animate={{ rotateY: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`${sizeClasses} rounded-lg shadow-xl overflow-hidden bg-white`}
    >
      <img 
        src={getCardImageUrl(card)} 
        alt={`${card.rank} of ${card.suit}`}
        className="w-full h-full object-contain"
        style={{ 
          display: 'block',
          imageRendering: '-webkit-optimize-contrast'
        }}
      />
    </motion.div>
  );
}

function CardBack({ index, total }: { index: number, total: number }) {
  const rotationAngle = total > 1 ? (index - (total - 1) / 2) * 10 : 0;
  const xOffset = total > 1 ? (index - (total - 1) / 2) * 12 : 0;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.8, y: -20 }}
      animate={{ 
        opacity: 1, 
        scale: 1, 
        y: 0,
        rotate: rotationAngle,
        x: xOffset
      }}
      transition={{ duration: 0.4, ease: "easeOut", delay: index * 0.05 }}
      style={{ 
        transformOrigin: 'bottom center',
        zIndex: index
      }}
      className="absolute bg-gradient-to-br from-blue-500 to-blue-700 rounded shadow-lg w-7 h-10 flex items-center justify-center border border-blue-800 overflow-hidden">
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-1 border border-white rounded"></div>
      </div>
      <div className="text-white text-sm font-bold opacity-50">♠</div>
    </motion.div>
  );
}

function OpponentCardComponent({ card, index, total, folded }: { card: Card, index: number, total: number, folded?: boolean }) {
  const rotationAngle = total > 1 ? (index - (total - 1) / 2) * 10 : 0;
  const xOffset = total > 1 ? (index - (total - 1) / 2) * 12 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: -20 }}
      animate={{ 
        opacity: folded ? 0.3 : 1, 
        scale: folded ? 0.9 : 1, 
        y: 0,
        rotate: rotationAngle,
        x: xOffset
      }}
      transition={{ duration: 0.4, ease: "easeOut", delay: index * 0.05 }}
      style={{ 
        transformOrigin: 'bottom center',
        zIndex: index
      }}
      className="absolute w-9 h-12 rounded-lg shadow-xl overflow-hidden bg-white"
    >
      <img 
        src={getCardImageUrl(card)} 
        alt={`${card.rank} of ${card.suit}`}
        className="w-full h-full object-contain"
        style={{ 
          display: 'block',
          imageRendering: '-webkit-optimize-contrast'
        }}
      />
    </motion.div>
  );
}

function PlayerCardComponent({ card, index, total, folded }: { card: Card, index: number, total: number, folded?: boolean }) {
  // 扇状の回転角度を計算
  const rotationAngle = total > 1 ? (index - (total - 1) / 2) * 15 : 0;
  const xOffset = total > 1 ? (index - (total - 1) / 2) * 25 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 100, rotate: 0 }}
      animate={{ 
        opacity: folded ? 0.3 : 1, 
        y: 0, 
        rotate: rotationAngle,
        x: xOffset,
        scale: folded ? 0.9 : 1
      }}
      transition={{ 
        type: "spring", 
        stiffness: 200, 
        damping: 20,
        delay: index * 0.1
      }}
      style={{ 
        transformOrigin: 'bottom center',
        zIndex: index
      }}
      className="absolute w-14 h-[76px] rounded-lg shadow-2xl overflow-hidden bg-white"
    >
      <img 
        src={getCardImageUrl(card)} 
        alt={`${card.rank} of ${card.suit}`}
        className="w-full h-full object-contain"
        style={{ 
          display: 'block',
          imageRendering: '-webkit-optimize-contrast'
        }}
      />
    </motion.div>
  );
}

// 効果音生成用のユーティリティ関数
const playSound = (type: 'chip' | 'card' | 'fold' | 'check' | 'win') => {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  switch (type) {
    case 'chip':
      // チップ音：短い高めのクリック音
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.05);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
      break;
      
    case 'card':
      // カード音：短いスワイプ音
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.08);
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.08);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.08);
      break;
      
    case 'fold':
      // フォールド音：下がるトーン
      oscillator.frequency.setValueAtTime(500, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.15);
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.15);
      break;
      
    case 'check':
      // チェック音：シンプルなクリック
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.05);
      break;
      
    case 'win':
      // 勝利音：上がるメロディ
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(500, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
      break;
  }
};

export const IphoneProMax = (): JSX.Element => {
  const [gameId, setGameId] = useState<string | null>(null);
  const [raiseAmount, setRaiseAmount] = useState(50);
  const [showRaiseSlider, setShowRaiseSlider] = useState(false);
  const [showAllIn, setShowAllIn] = useState(false);
  const [showWinnerHand, setShowWinnerHand] = useState<string | null>(null);
  const [flyingChips, setFlyingChips] = useState<{ id: number; from: string }[]>([]);
  const [chipIdCounter, setChipIdCounter] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [displayPot, setDisplayPot] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ id: number; text: string; sender: string; time: string }>>([]);
  const [turnTimer, setTurnTimer] = useState(15);
  const [isPlayerTurn, setIsPlayerTurn] = useState(false);
  
  const [, setLocation] = useLocation();

  const createGameMutation = useMutation({
    mutationFn: async (count: number) => {
      const userId = localStorage.getItem('userId');
      const response = await apiRequest('POST', '/api/game', { playerCount: count, userId });
      const data = await response.json() as GameState;
      return data;
    },
    onSuccess: (data) => {
      setGameId(data.id);
    }
  });

  const userId = localStorage.getItem('userId');

  const { data: game, isLoading } = useQuery<GameState>({
    queryKey: ['/api/game', gameId],
    enabled: !!gameId
  });

  const { data: currentUser } = useQuery<UserType>({
    queryKey: ['/api/user', userId],
    enabled: !!userId,
  });

  const actionMutation = useMutation({
    mutationFn: async ({ action, raiseAmount }: { action: PlayerAction, raiseAmount?: number }) => {
      const response = await apiRequest('POST', `/api/game/${gameId}/action`, {
        playerId: '1',
        action,
        raiseAmount
      });
      const data = await response.json() as GameState;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/game', gameId] });
    }
  });

  const updateChipsMutation = useMutation({
    mutationFn: async (chips: number) => {
      const userId = localStorage.getItem('userId');
      if (!userId) return;
      const response = await apiRequest('PATCH', `/api/user/${userId}/chips`, { chips });
      const data = await response.json();
      return data;
    }
  });

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      window.location.href = '/login';
      return;
    }
    createGameMutation.mutate(9);
  }, []);

  useEffect(() => {
    if (game?.phase === 'showdown') {
      if (game?.winnerHand) {
        setShowWinnerHand(game.winnerHand);
        setTimeout(() => setShowWinnerHand(null), 2000);
      }
      if (game?.winnerId === '1') {
        playSound('win');
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }

      const userId = localStorage.getItem('userId');
      if (userId && game.players[0]) {
        updateChipsMutation.mutate(game.players[0].chips);
      }

      const timer = setTimeout(() => {
        setGameId(null);
        createGameMutation.mutate(9);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [game?.phase]);

  // フロップ、ターン、リバー時のカード音
  useEffect(() => {
    if (game?.phase === 'flop' || game?.phase === 'turn' || game?.phase === 'river') {
      playSound('card');
    }
  }, [game?.phase, game?.communityCards?.length]);

  useEffect(() => {
    if (game?.pot !== undefined && game.pot !== displayPot) {
      const diff = game.pot - displayPot;
      const steps = 10;
      const increment = diff / steps;
      let current = displayPot;
      
      const interval = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= game.pot) || (increment < 0 && current <= game.pot)) {
          setDisplayPot(game.pot);
          clearInterval(interval);
        } else {
          setDisplayPot(Math.round(current));
        }
      }, 30);
      
      return () => clearInterval(interval);
    }
  }, [game?.pot]);

  const player = game?.players.find(p => p.id === '1');

  useEffect(() => {
    if (!game || game.phase === 'showdown' || !player) {
      setIsPlayerTurn(false);
      return;
    }

    const playerNeedAction = !player.folded && 
      (game.currentBet === 0 || player.currentBet < game.currentBet || 
       (game.currentBet > 0 && player.currentBet === game.currentBet && 
        game.players.some(p => p.lastAction === 'raise')));

    setIsPlayerTurn(playerNeedAction);
    
    if (playerNeedAction) {
      setTurnTimer(15);
    }
  }, [game, player]);

  useEffect(() => {
    if (!isPlayerTurn || turnTimer <= 0) return;

    const interval = setInterval(() => {
      setTurnTimer(prev => {
        if (prev <= 1) {
          const canCheck = game?.currentBet === 0 || player?.currentBet === game?.currentBet;
          handleAction(canCheck ? 'check' : 'fold');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlayerTurn, turnTimer]);

  const handleAction = (action: PlayerAction) => {
    // 効果音を再生
    if (action === 'fold') {
      playSound('fold');
    } else if (action === 'check') {
      playSound('check');
    } else if (action === 'raise' || action === 'call') {
      playSound('chip');
    }

    if (action === 'raise' || action === 'call') {
      const newChip = { id: chipIdCounter, from: 'player' };
      setFlyingChips(prev => [...prev, newChip]);
      setChipIdCounter(prev => prev + 1);
      setTimeout(() => {
        setFlyingChips(prev => prev.filter(chip => chip.id !== newChip.id));
      }, 800);
    }
    
    if (action === 'raise') {
      if (raiseAmount === player?.chips) {
        setShowAllIn(true);
        setTimeout(() => setShowAllIn(false), 2000);
      }
      actionMutation.mutate({ action, raiseAmount });
    } else {
      actionMutation.mutate({ action });
    }
  };

  const opponents = game?.players.filter(p => p.id !== '1') || [];
  const canCheck = game?.currentBet === 0 || player?.currentBet === game?.currentBet;
  const canCall = (game?.currentBet ?? 0) > 0 && player?.currentBet !== game?.currentBet;

  const getPlayerPosition = (index: number, total: number) => {
    const positions = [
      { top: '58%', left: '18%', transform: 'translate(-50%, 0)' },  // AI 1
      { top: '35%', left: '18%', transform: 'translate(-50%, 0)' },  // AI 2
      { top: '18%', left: '18%', transform: 'translate(-50%, 0)' },  // AI 3
      { top: '4%', left: '32%', transform: 'translate(-50%, 0)' },   // AI 4
      { top: '4%', left: '68%', transform: 'translate(-50%, 0)' },   // AI 5
      { top: '18%', left: '82%', transform: 'translate(-50%, 0)' },  // AI 6
      { top: '35%', left: '82%', transform: 'translate(-50%, 0)' },  // AI 7
      { top: '58%', left: '82%', transform: 'translate(-50%, 0)' },  // AI 8
      { top: '72%', left: '50%', transform: 'translate(-50%, 0)' }
    ];

    if (index >= positions.length) return positions[0];
    return positions[index];
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-green-900">
      <img
        className="absolute inset-0 w-full h-full object-cover"
        alt="Poker in Japan background"
        src="/figmaAssets/-------------png-1.png"
      />
      
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-2xl">読み込み中...</div>
        </div>
      ) : game && (
        <>
          {showAllIn && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 pointer-events-none"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-red-600/20 via-yellow-500/20 to-red-600/20 animate-pulse" />
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 200, 
                  damping: 10 
                }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <div className="relative">
                  <motion.div
                    animate={{ 
                      scale: [1, 1.2, 1],
                      rotate: [0, 5, -5, 0]
                    }}
                    transition={{ 
                      repeat: Infinity, 
                      duration: 0.5 
                    }}
                    className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-red-500 to-yellow-400 drop-shadow-2xl"
                    style={{
                      textShadow: '0 0 30px rgba(255, 215, 0, 0.8), 0 0 60px rgba(255, 0, 0, 0.6)'
                    }}
                  >
                    ALL IN
                  </motion.div>
                  <motion.div
                    animate={{ 
                      opacity: [0.5, 1, 0.5],
                      scale: [1, 1.5, 1]
                    }}
                    transition={{ 
                      repeat: Infinity, 
                      duration: 1 
                    }}
                    className="absolute inset-0 bg-yellow-400/30 blur-3xl"
                  />
                </div>
              </motion.div>
            </motion.div>
          )}

          {showWinnerHand && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 pointer-events-none"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-yellow-600/20 via-amber-500/20 to-yellow-600/20 animate-pulse" />
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 200, 
                  damping: 10 
                }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <div className="relative">
                  <motion.div
                    animate={{ 
                      scale: [1, 1.2, 1],
                      rotate: [0, 5, -5, 0]
                    }}
                    transition={{ 
                      repeat: Infinity, 
                      duration: 0.5 
                    }}
                    className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-400 drop-shadow-2xl"
                    style={{
                      textShadow: '0 0 30px rgba(255, 215, 0, 0.8), 0 0 60px rgba(251, 191, 36, 0.6)'
                    }}
                  >
                    {showWinnerHand}
                  </motion.div>
                  <motion.div
                    animate={{ 
                      opacity: [0.5, 1, 0.5],
                      scale: [1, 1.5, 1]
                    }}
                    transition={{ 
                      repeat: Infinity, 
                      duration: 1 
                    }}
                    className="absolute inset-0 bg-yellow-400/30 blur-3xl"
                  />
                </div>
              </motion.div>
            </motion.div>
          )}

          {flyingChips.map(chip => (
            <motion.div
              key={chip.id}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{ 
                x: 0,
                y: -300,
                opacity: 0,
                scale: 0.5
              }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="absolute bottom-32 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
            >
              <img src={chipIcon} alt="chip" className="w-10 h-10" />
            </motion.div>
          ))}

          {showConfetti && (
            <div className="absolute inset-0 z-50 pointer-events-none overflow-hidden">
              {[...Array(50)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ 
                    x: Math.random() * window.innerWidth, 
                    y: -20,
                    rotate: 0,
                    opacity: 1
                  }}
                  animate={{ 
                    y: window.innerHeight + 20,
                    rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
                    opacity: 0
                  }}
                  transition={{ 
                    duration: 2 + Math.random() * 2,
                    delay: Math.random() * 0.5,
                    ease: "linear"
                  }}
                  className="absolute w-3 h-3 rounded-sm"
                  style={{
                    backgroundColor: ['#FFD700', '#FFA500', '#FF69B4', '#87CEEB', '#98FB98'][Math.floor(Math.random() * 5)]
                  }}
                />
              ))}
            </div>
          )}
          
          <Sheet open={showMenu} onOpenChange={setShowMenu}>
            <SheetTrigger asChild>
              <Button
                data-testid="button-menu"
                variant="ghost"
                size="icon"
                className="absolute top-4 left-4 z-10 bg-gradient-to-br from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-gradient-to-br from-slate-900 to-slate-800 text-white border-slate-700">
              <SheetHeader>
                <SheetTitle className="text-white text-xl">メニュー</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-2">
                <Button
                  data-testid="menu-hand-history"
                  onClick={() => { setShowMenu(false); setLocation('/history'); }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <History className="mr-3 h-5 w-5" />
                  ハンド履歴
                </Button>
                <Button
                  data-testid="menu-profile"
                  onClick={() => { setShowMenu(false); setLocation('/profile'); }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <UserCircle className="mr-3 h-5 w-5" />
                  プロフィール編集
                </Button>
                <Button
                  data-testid="menu-earnings"
                  onClick={() => { setShowMenu(false); }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <Trophy className="mr-3 h-5 w-5" />
                  獲得金額
                </Button>
                <Button
                  data-testid="menu-share"
                  onClick={() => { 
                    setShowMenu(false);
                    if (navigator.share) {
                      navigator.share({
                        title: 'Poker in Japan',
                        text: 'テキサスホールデムポーカーをプレイしよう！',
                        url: window.location.href
                      });
                    }
                  }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <Share2 className="mr-3 h-5 w-5" />
                  シェア
                </Button>
                <Button
                  data-testid="menu-stats"
                  onClick={() => { setShowMenu(false); }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <BarChart3 className="mr-3 h-5 w-5" />
                  統計
                </Button>
                <Button
                  data-testid="menu-settings"
                  onClick={() => { setShowMenu(false); setLocation('/profile'); }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <Settings className="mr-3 h-5 w-5" />
                  設定
                </Button>
                <Button
                  data-testid="menu-rules"
                  onClick={() => { setShowMenu(false); }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:bg-white/10"
                >
                  <Book className="mr-3 h-5 w-5" />
                  ゲームルール
                </Button>
                <div className="pt-4 border-t border-slate-700">
                  <Button
                    data-testid="menu-logout"
                    onClick={() => { 
                      localStorage.removeItem('userId');
                      setLocation('/login');
                    }}
                    variant="ghost"
                    className="w-full justify-start text-red-400 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <LogOut className="mr-3 h-5 w-5" />
                    ログアウト
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <Sheet open={showChat} onOpenChange={setShowChat}>
            <SheetTrigger asChild>
              <Button
                data-testid="button-chat"
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 z-10 bg-gradient-to-br from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white"
              >
                <MessageSquare className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 bg-gradient-to-br from-slate-900 to-slate-800 text-white border-slate-700 flex flex-col">
              <SheetHeader>
                <SheetTitle className="text-white text-xl">チャット</SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto mt-4 space-y-3 pr-2">
                {chatMessages.length === 0 ? (
                  <div className="text-slate-400 text-center py-8">
                    メッセージはまだありません
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div key={msg.id} className="bg-slate-800/50 rounded-lg p-3">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-semibold text-blue-400">{msg.sender}</span>
                        <span className="text-xs text-slate-500">{msg.time}</span>
                      </div>
                      <p className="text-sm">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-4 flex gap-2">
                <Input
                  data-testid="input-chat-message"
                  placeholder="メッセージを入力..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && chatMessage.trim()) {
                      const now = new Date();
                      setChatMessages([...chatMessages, {
                        id: Date.now(),
                        text: chatMessage,
                        sender: currentUser?.displayName || currentUser?.username || 'あなた',
                        time: `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`
                      }]);
                      setChatMessage('');
                    }
                  }}
                  className="flex-1 bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                />
                <Button
                  data-testid="button-send-chat"
                  onClick={() => {
                    if (chatMessage.trim()) {
                      const now = new Date();
                      setChatMessages([...chatMessages, {
                        id: Date.now(),
                        text: chatMessage,
                        sender: currentUser?.displayName || currentUser?.username || 'あなた',
                        time: `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`
                      }]);
                      setChatMessage('');
                    }
                  }}
                  size="icon"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="absolute top-2 left-1/2 -translate-x-1/2 text-white text-center bg-black/50 px-4 py-1 rounded-lg">
            {game.phase === 'betting' && 'プリフロップ'}
            {game.phase === 'flop' && 'フロップ'}
            {game.phase === 'turn' && 'ターン'}
            {game.phase === 'river' && 'リバー'}
            {game.phase === 'showdown' && 'ショーダウン'}
          </div>

          {opponents.map((opp, idx) => {
            const position = getPlayerPosition(idx, opponents.length);
            const oppPlayerIndex = game.players.findIndex(p => p.id === opp.id);
            const isOppTurn = !opp.folded && game.phase !== 'showdown' && game.currentPlayerIndex === oppPlayerIndex;
            return (
              <div
                key={opp.id}
                className="absolute flex flex-col items-center"
                style={position}
              >
                <div className="flex items-center gap-1 mb-1 relative">
                  <div className="relative">
                    {isOppTurn && (
                      <svg className="absolute -inset-1 w-[56px] h-[56px]" style={{ transform: 'rotate(-90deg)' }}>
                        <circle
                          cx="28"
                          cy="28"
                          r="26"
                          stroke="rgba(59, 130, 246, 0.3)"
                          strokeWidth="3"
                          fill="none"
                        />
                        <motion.circle
                          cx="28"
                          cy="28"
                          r="26"
                          stroke="#3b82f6"
                          strokeWidth="3"
                          fill="none"
                          strokeDasharray={163.4}
                          animate={{ strokeDashoffset: [0, 163.4] }}
                          transition={{ duration: 15, ease: "linear", repeat: Infinity }}
                        />
                      </svg>
                    )}
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg ${opp.folded ? 'opacity-50' : ''} ${game.phase === 'showdown' && game.winnerId === opp.id ? 'ring-4 ring-yellow-400 shadow-2xl' : ''}`}>
                      <User className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  {game.phase === 'showdown' && game.winnerId === opp.id && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap shadow-lg z-20">
                      勝者
                    </div>
                  )}
                  {opp.isDealer && (
                    <div className="absolute -top-2 -left-2 w-6 h-6 bg-white text-black rounded-full font-bold text-xs flex items-center justify-center border-2 border-yellow-500 shadow-lg z-10">
                      D
                    </div>
                  )}
                  {opp.isSmallBlind && (
                    <div className="absolute -top-2 -left-2 w-6 h-6 bg-red-500 text-white rounded-full font-bold text-xs flex items-center justify-center border-2 border-red-300 shadow-lg z-10">
                      SB
                    </div>
                  )}
                  {opp.isBigBlind && (
                    <div className="absolute -top-2 -left-2 w-6 h-6 bg-blue-700 text-white rounded-full font-bold text-xs flex items-center justify-center border-2 border-blue-400 shadow-lg z-10">
                      BB
                    </div>
                  )}
                  {opp.hand.length > 0 && !opp.folded && (
                    <div className="relative w-16 h-11">
                      {game.phase === 'showdown' ? (
                        opp.hand.map((card, i) => (
                          <OpponentCardComponent key={i} card={card} index={i} total={opp.hand.length} folded={opp.folded} />
                        ))
                      ) : (
                        opp.hand.map((_, i) => (
                          <CardBack key={i} index={i} total={opp.hand.length} />
                        ))
                      )}
                    </div>
                  )}
                  {opp.currentBet > 0 && !opp.folded && (
                    <div className="absolute -top-2 -right-2 bg-blue-600 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold border-2 border-blue-400 flex items-center gap-0.5 shadow-lg z-10">
                      <img src={chipIcon} alt="chip" className="w-4 h-4" />
                      {opp.currentBet}
                    </div>
                  )}
                </div>
                <div className={`bg-black/70 text-white px-2 py-1 rounded text-center ${opp.folded ? 'opacity-50' : ''}`}>
                  <div className="text-xs font-semibold">{opp.name}</div>
                  <div className="text-[10px] flex items-center justify-center gap-1">
                    <img src={chipIcon} alt="chip" className="w-4 h-4" />
                    <span>チップ: {opp.chips}</span>
                  </div>
                </div>
                {opp.lastAction && (
                  <div className={`text-xs font-bold mt-1 px-2 py-0.5 rounded ${
                    opp.lastAction === 'fold' ? 'bg-red-500 text-white' :
                    opp.lastAction === 'raise' ? 'bg-yellow-500 text-white' :
                    opp.lastAction === 'call' ? 'bg-blue-500 text-white' :
                    'bg-green-500 text-white'
                  }`}>
                    {opp.lastAction === 'fold' ? 'フォールド' :
                     opp.lastAction === 'raise' ? 'レイズ' :
                     opp.lastAction === 'call' ? 'コール' :
                     'チェック'}
                  </div>
                )}
              </div>
            );
          })}

          <div className="absolute top-[55%] left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3">
            {game.communityCards.length > 0 && (
              <div className="flex gap-2 mb-2">
                {game.communityCards.map((card, i) => (
                  <CardComponent key={i} card={card} large={true} />
                ))}
              </div>
            )}
            
            <motion.div 
              key={displayPot}
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.3 }}
              className="bg-black/70 text-white px-4 py-1.5 rounded-full text-base font-bold flex items-center gap-2"
            >
              <img src={chipIcon} alt="chip" className="w-5 h-5" />
              <span>ポット: {displayPot}</span>
            </motion.div>
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4">
            <div className="flex flex-col items-center mb-3">
              <div className="flex items-center gap-2 mb-2 relative">
                <div className="relative">
                  {isPlayerTurn && (
                    <svg className="absolute -inset-1 w-[72px] h-[72px]" style={{ transform: 'rotate(-90deg)' }}>
                      <circle
                        cx="36"
                        cy="36"
                        r="34"
                        stroke="rgba(59, 130, 246, 0.3)"
                        strokeWidth="4"
                        fill="none"
                      />
                      <motion.circle
                        cx="36"
                        cy="36"
                        r="34"
                        stroke="#3b82f6"
                        strokeWidth="4"
                        fill="none"
                        strokeDasharray={213.6}
                        initial={{ strokeDashoffset: 0 }}
                        animate={{ strokeDashoffset: 213.6 * (1 - turnTimer / 15) }}
                        transition={{ duration: 0.3 }}
                      />
                    </svg>
                  )}
                  <motion.div
                    animate={
                      !player?.folded && game.phase !== 'showdown' && game.currentPlayerIndex === 0
                        ? {
                            boxShadow: [
                              '0 0 0 0 rgba(59, 130, 246, 0.7)',
                              '0 0 0 10px rgba(59, 130, 246, 0)',
                              '0 0 0 0 rgba(59, 130, 246, 0.7)'
                            ]
                          }
                        : {}
                    }
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className={`w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-xl overflow-hidden ${player?.folded ? 'opacity-50' : ''} ${game.phase === 'showdown' && game.winnerId === '1' ? 'ring-4 ring-yellow-400 shadow-2xl' : ''}`}
                  >
                    {currentUser?.avatar ? (
                      <img src={currentUser.avatar} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-white" />
                    )}
                  </motion.div>
                  {isPlayerTurn && (
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap shadow-lg"
                    >
                      {turnTimer}秒
                    </motion.div>
                  )}
                </div>
                {game.phase === 'showdown' && game.winnerId === '1' && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-sm font-bold px-3 py-1 rounded-full whitespace-nowrap shadow-lg z-20">
                    勝者
                  </div>
                )}
                {player?.isDealer && (
                  <div className="absolute -top-2 left-1 w-7 h-7 bg-white text-black rounded-full font-bold text-sm flex items-center justify-center border-2 border-yellow-500 shadow-lg z-10">
                    D
                  </div>
                )}
                {player?.isSmallBlind && (
                  <div className="absolute -top-2 left-1 w-7 h-7 bg-red-500 text-white rounded-full font-bold text-[10px] flex items-center justify-center border-2 border-red-300 shadow-lg z-10">
                    SB
                  </div>
                )}
                {player?.isBigBlind && (
                  <div className="absolute -top-2 left-1 w-7 h-7 bg-blue-700 text-white rounded-full font-bold text-[10px] flex items-center justify-center border-2 border-blue-400 shadow-lg z-10">
                    BB
                  </div>
                )}
                {player && player.hand.length > 0 && (
                  <div className="relative w-28 h-20">
                    {player.hand.map((card, i) => (
                      <PlayerCardComponent key={i} card={card} index={i} total={player.hand.length} folded={player.folded} />
                    ))}
                  </div>
                )}
              </div>
              
              <div className="bg-black/70 text-white px-4 py-2 rounded-lg text-center">
                <div className="text-sm font-semibold">{currentUser?.displayName || currentUser?.username || 'あなた'}</div>
                <div className="text-xs flex items-center justify-center gap-3">
                  <span className="flex items-center gap-1">
                    <img src={chipIcon} alt="chip" className="w-4 h-4" />
                    チップ: {player?.chips}
                  </span>
                  <span className="flex items-center gap-1">
                    <img src={chipIcon} alt="chip" className="w-4 h-4" />
                    ベット: {player?.currentBet}
                  </span>
                </div>
              </div>
            </div>

            {!player?.folded && game.phase !== 'showdown' && (
              <div className="space-y-2">
                {!showRaiseSlider ? (
                  <div className="flex gap-1 justify-center">
                    <Button
                      data-testid="button-fold"
                      onClick={() => handleAction('fold')}
                      disabled={actionMutation.isPending}
                      size="sm"
                      className="flex-1 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white"
                    >
                      フォールド
                    </Button>
                    {canCheck && (
                      <Button
                        data-testid="button-check"
                        onClick={() => handleAction('check')}
                        disabled={actionMutation.isPending}
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-green-600 to-green-800 hover:from-green-700 hover:to-green-900 text-white"
                      >
                        チェック
                      </Button>
                    )}
                    {canCall && (
                      <Button
                        data-testid="button-call"
                        onClick={() => handleAction('call')}
                        disabled={actionMutation.isPending}
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-green-600 to-green-800 hover:from-green-700 hover:to-green-900 text-white"
                      >
                        コール
                      </Button>
                    )}
                    <Button
                      data-testid="button-raise"
                      onClick={() => setShowRaiseSlider(true)}
                      disabled={actionMutation.isPending}
                      size="sm"
                      className="flex-1 bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white"
                    >
                      レイズ
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <img src={chipIcon} alt="chip" className="w-10 h-10" />
                        <span className="text-white text-3xl font-bold">
                          {raiseAmount === player?.chips ? 'オールイン' : raiseAmount}
                        </span>
                      </div>
                      <Slider
                        value={[raiseAmount]}
                        onValueChange={(value) => setRaiseAmount(value[0])}
                        min={10}
                        max={player?.chips || 0}
                        step={10}
                        orientation="vertical"
                        className="h-32"
                      />
                    </div>
                    <div className="flex gap-2 justify-center">
                      <Button
                        data-testid="button-cancel-raise"
                        onClick={() => setShowRaiseSlider(false)}
                        disabled={actionMutation.isPending}
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                      >
                        キャンセル
                      </Button>
                      <Button
                        data-testid="button-confirm-raise"
                        onClick={() => {
                          handleAction('raise');
                          setShowRaiseSlider(false);
                        }}
                        disabled={actionMutation.isPending}
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white"
                      >
                        {raiseAmount === player?.chips ? 'オールイン確定' : 'レイズ確定'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
};

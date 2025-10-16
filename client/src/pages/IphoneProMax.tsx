import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { type GameState, type Card, type PlayerAction } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Slider } from '@/components/ui/slider';
import { User, Menu, MessageSquare, Coins } from 'lucide-react';
import { motion } from 'framer-motion';

const suitSymbols = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠'
};

const suitGradients = {
  hearts: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
  diamonds: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
  clubs: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  spades: 'linear-gradient(135deg, #374151 0%, #111827 100%)'
};

function CardComponent({ card, large = false, medium = false }: { card: Card, large?: boolean, medium?: boolean }) {
  const sizeClasses = large ? "w-16 h-[88px]" : medium ? "w-14 h-[76px]" : "w-9 h-12";
  const cornerSize = large ? "text-lg" : medium ? "text-base" : "text-xs";
  const centerSize = large ? "text-3xl" : medium ? "text-xl" : "text-base";
  const borderWidth = large ? "border-2" : medium ? "border-2" : "border";
  const topPadding = large ? "top-1" : medium ? "top-0.5" : "top-0.5";
  const leftPadding = large ? "left-1" : medium ? "left-0.5" : "left-0.5";
  const bottomPadding = large ? "bottom-1" : medium ? "bottom-0.5" : "bottom-0.5";
  const rightPadding = large ? "right-1" : medium ? "right-0.5" : "right-0.5";
  const gradient = suitGradients[card.suit];
  
  const gradientStyle = {
    background: gradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
  };
  
  return (
    <motion.div 
      initial={{ rotateY: 180, opacity: 0 }}
      animate={{ rotateY: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      style={{ transformStyle: 'preserve-3d' }}
      className={`bg-white rounded-lg shadow-xl ${sizeClasses} ${borderWidth} border-gray-300 relative`}>
      {/* 左上 */}
      <div className={`absolute ${topPadding} ${leftPadding} flex flex-col items-center leading-tight`}>
        <div className={`${cornerSize} font-bold`} style={gradientStyle}>
          {card.rank}
        </div>
        <div className={`${cornerSize} -mt-0.5`} style={gradientStyle}>
          {suitSymbols[card.suit]}
        </div>
      </div>
      
      {/* 右下（回転） */}
      <div className={`absolute ${bottomPadding} ${rightPadding} flex flex-col items-center leading-tight rotate-180`}>
        <div className={`${cornerSize} font-bold`} style={gradientStyle}>
          {card.rank}
        </div>
        <div className={`${cornerSize} -mt-0.5`} style={gradientStyle}>
          {suitSymbols[card.suit]}
        </div>
      </div>
      
      {/* 中央 */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={`${centerSize} font-bold`} style={gradientStyle}>
          {suitSymbols[card.suit]}
        </div>
      </div>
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
  const gradient = suitGradients[card.suit];
  
  const gradientStyle = {
    background: gradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
  };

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
      className="absolute w-9 h-12"
    >
      <div className="bg-white rounded-lg shadow-xl w-9 h-12 border border-gray-300 relative">
        <div className="absolute top-0.5 left-0.5 flex flex-col items-center leading-tight">
          <div className="text-xs font-bold" style={gradientStyle}>
            {card.rank}
          </div>
          <div className="text-xs -mt-0.5" style={gradientStyle}>
            {suitSymbols[card.suit]}
          </div>
        </div>
        
        <div className="absolute bottom-0.5 right-0.5 flex flex-col items-center leading-tight rotate-180">
          <div className="text-xs font-bold" style={gradientStyle}>
            {card.rank}
          </div>
          <div className="text-xs -mt-0.5" style={gradientStyle}>
            {suitSymbols[card.suit]}
          </div>
        </div>
        
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-base font-bold" style={gradientStyle}>
            {suitSymbols[card.suit]}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function PlayerCardComponent({ card, index, total, folded }: { card: Card, index: number, total: number, folded?: boolean }) {
  const gradient = suitGradients[card.suit];
  
  const gradientStyle = {
    background: gradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
  };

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
      className="absolute w-14 h-[76px]"
    >
      <div className="bg-white rounded-lg shadow-2xl w-14 h-[76px] border-2 border-gray-300 relative">
        <div className="absolute top-0.5 left-0.5 flex flex-col items-center leading-tight">
          <div className="text-base font-bold" style={gradientStyle}>
            {card.rank}
          </div>
          <div className="text-base -mt-0.5" style={gradientStyle}>
            {suitSymbols[card.suit]}
          </div>
        </div>
        
        <div className="absolute bottom-0.5 right-0.5 flex flex-col items-center leading-tight rotate-180">
          <div className="text-base font-bold" style={gradientStyle}>
            {card.rank}
          </div>
          <div className="text-base -mt-0.5" style={gradientStyle}>
            {suitSymbols[card.suit]}
          </div>
        </div>
        
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-xl font-bold" style={gradientStyle}>
            {suitSymbols[card.suit]}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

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

  const createGameMutation = useMutation({
    mutationFn: async (count: number) => {
      const response = await apiRequest('POST', '/api/game', { playerCount: count });
      const data = await response.json() as GameState;
      return data;
    },
    onSuccess: (data) => {
      setGameId(data.id);
    }
  });

  const { data: game, isLoading } = useQuery<GameState>({
    queryKey: ['/api/game', gameId],
    enabled: !!gameId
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

  useEffect(() => {
    createGameMutation.mutate(9);
  }, []);

  useEffect(() => {
    if (game?.phase === 'showdown') {
      if (game?.winnerHand) {
        setShowWinnerHand(game.winnerHand);
        setTimeout(() => setShowWinnerHand(null), 2000);
      }
      if (game?.winnerId === '1') {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }
      const timer = setTimeout(() => {
        setGameId(null);
        createGameMutation.mutate(9);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [game?.phase]);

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

  const handleAction = (action: PlayerAction) => {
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

  const player = game?.players.find(p => p.id === '1');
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
              <Coins className="w-8 h-8 text-yellow-400" />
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
          
          <Button
            data-testid="button-menu"
            variant="ghost"
            size="icon"
            className="absolute top-4 left-4 z-10 bg-gradient-to-br from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white"
          >
            <Menu className="h-6 w-6" />
          </Button>

          <Button
            data-testid="button-chat"
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 bg-gradient-to-br from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white"
          >
            <MessageSquare className="h-6 w-6" />
          </Button>

          <div className="absolute top-2 left-1/2 -translate-x-1/2 text-white text-center bg-black/50 px-4 py-1 rounded-lg">
            {game.phase === 'betting' && 'プリフロップ'}
            {game.phase === 'flop' && 'フロップ'}
            {game.phase === 'turn' && 'ターン'}
            {game.phase === 'river' && 'リバー'}
            {game.phase === 'showdown' && 'ショーダウン'}
          </div>

          {opponents.map((opp, idx) => {
            const position = getPlayerPosition(idx, opponents.length);
            return (
              <div
                key={opp.id}
                className="absolute flex flex-col items-center"
                style={position}
              >
                <div className="flex items-center gap-1 mb-1 relative">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg ${opp.folded ? 'opacity-50' : ''} ${game.phase === 'showdown' && game.winnerId === opp.id ? 'ring-4 ring-yellow-400 shadow-2xl' : ''}`}>
                    <User className="w-6 h-6 text-white" />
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
                  {opp.hand.length > 0 && (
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
                      <Coins className="w-2 h-2" />
                      {opp.currentBet}
                    </div>
                  )}
                </div>
                <div className={`bg-black/70 text-white px-2 py-1 rounded text-center ${opp.folded ? 'opacity-50' : ''}`}>
                  <div className="text-xs font-semibold">{opp.name}</div>
                  <div className="text-[10px] flex items-center justify-center gap-1">
                    <Coins className="w-3 h-3 text-yellow-400" />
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
              <Coins className="w-4 h-4 text-yellow-400" />
              <span>ポット: {displayPot}</span>
            </motion.div>
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4">
            <div className="flex flex-col items-center mb-3">
              <div className="flex items-center gap-2 mb-2 relative">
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
                  className={`w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-xl ${player?.folded ? 'opacity-50' : ''} ${game.phase === 'showdown' && game.winnerId === '1' ? 'ring-4 ring-yellow-400 shadow-2xl' : ''}`}
                >
                  <User className="w-8 h-8 text-white" />
                </motion.div>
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
                <div className="text-sm font-semibold">あなた</div>
                <div className="text-xs flex items-center justify-center gap-3">
                  <span className="flex items-center gap-1">
                    <Coins className="w-3 h-3 text-yellow-400" />
                    チップ: {player?.chips}
                  </span>
                  <span className="flex items-center gap-1">
                    <Coins className="w-3 h-3 text-blue-400" />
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
                      className="flex-1 bg-gradient-to-r from-yellow-500 to-yellow-700 hover:from-yellow-600 hover:to-yellow-800 text-white"
                    >
                      レイズ
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-white text-xs flex items-center gap-1">
                          <Coins className="w-3 h-3 text-yellow-400" />
                          額:
                        </span>
                        <span className="text-white text-lg font-bold">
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
                        className="flex-1"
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

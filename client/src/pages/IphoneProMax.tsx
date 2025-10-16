import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { type GameState, type Card, type PlayerAction } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Slider } from '@/components/ui/slider';
import { User, Menu, MessageSquare, Coins } from 'lucide-react';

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
    <div className={`bg-white rounded-lg shadow-xl ${sizeClasses} ${borderWidth} border-gray-300 relative`}>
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
    </div>
  );
}

function CardBack() {
  return (
    <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded shadow-lg w-7 h-10 flex items-center justify-center border border-blue-800 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-1 border border-white rounded"></div>
      </div>
      <div className="text-white text-sm font-bold opacity-50">♠</div>
    </div>
  );
}

export const IphoneProMax = (): JSX.Element => {
  const [gameId, setGameId] = useState<string | null>(null);
  const [raiseAmount, setRaiseAmount] = useState(50);
  const [playerCount, setPlayerCount] = useState(2);
  const [showPlayerSelect, setShowPlayerSelect] = useState(true);
  const [showRaiseSlider, setShowRaiseSlider] = useState(false);

  const createGameMutation = useMutation({
    mutationFn: async (count: number) => {
      const response = await apiRequest('POST', '/api/game', { playerCount: count });
      const data = await response.json() as GameState;
      return data;
    },
    onSuccess: (data) => {
      setGameId(data.id);
      setShowPlayerSelect(false);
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
    // プレイヤー選択画面を表示するため、自動でゲームを作成しない
  }, []);

  const handleAction = (action: PlayerAction) => {
    if (action === 'raise') {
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
      { top: '58%', left: '12%', transform: 'translate(-50%, 0)' },  // AI 1 → AI 7の位置
      { top: '35%', left: '12%', transform: 'translate(-50%, 0)' },  // AI 2 → AI 5の位置
      { top: '18%', left: '12%', transform: 'translate(-50%, 0)' },  // AI 3
      { top: '18%', left: '88%', transform: 'translate(-50%, 0)' },  // AI 4
      { top: '4%', left: '70%', transform: 'translate(-50%, 0)' },   // AI 5 → AI 2の位置
      { top: '35%', left: '88%', transform: 'translate(-50%, 0)' },  // AI 6
      { top: '4%', left: '30%', transform: 'translate(-50%, 0)' },   // AI 7 → AI 1の位置
      { top: '58%', left: '88%', transform: 'translate(-50%, 0)' },  // AI 8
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
      
      {showPlayerSelect ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-black/80 p-6 rounded-lg max-w-sm w-full mx-4">
            <h2 className="text-white text-2xl font-bold mb-4 text-center">プレイヤー数を選択</h2>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                <Button
                  key={count}
                  data-testid={`button-player-${count}`}
                  onClick={() => setPlayerCount(count)}
                  variant={playerCount === count ? "default" : "outline"}
                  className="h-12"
                >
                  {count}人
                </Button>
              ))}
            </div>
            <Button
              data-testid="button-start-game"
              onClick={() => createGameMutation.mutate(playerCount)}
              disabled={createGameMutation.isPending}
              className="w-full h-12 text-lg"
            >
              ゲームを開始
            </Button>
          </div>
        </div>
      ) : isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-2xl">読み込み中...</div>
        </div>
      ) : game && (
        <>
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
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg ${opp.folded ? 'opacity-50' : ''}`}>
                    <User className="w-6 h-6 text-white" />
                  </div>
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
                    <div className="flex gap-0.5">
                      <CardBack />
                      <CardBack />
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
            
            <div className="bg-black/70 text-white px-6 py-2 rounded-full text-xl font-bold flex items-center gap-2">
              <Coins className="w-5 h-5 text-yellow-400" />
              <span>ポット: {game.pot}</span>
            </div>
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4">
            <div className="flex flex-col items-center mb-3">
              <div className="flex items-center gap-2 mb-2 relative">
                <div className={`w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-xl ${player?.folded ? 'opacity-50' : ''}`}>
                  <User className="w-8 h-8 text-white" />
                </div>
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
                  <div className="flex gap-2">
                    {player.hand.map((card, i) => (
                      <CardComponent key={i} card={card} medium={true} />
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
                        className="flex-1"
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

            {game.phase === 'showdown' && (
              <div className="text-center space-y-2">
                <div className="bg-black/70 text-white p-3 rounded-lg max-h-48 overflow-y-auto">
                  <div className="text-base font-bold mb-2">ゲーム終了</div>
                  <div className="space-y-1 text-xs">
                    {player && player.hand.length > 0 && (
                      <div>
                        あなた: {player.hand.map((card: Card, i: number) => (
                          <span key={i}>{card.rank}{suitSymbols[card.suit]} </span>
                        ))}
                      </div>
                    )}
                    {opponents.map((opp) => (
                      opp.hand.length > 0 && (
                        <div key={opp.id}>
                          {opp.name}: {opp.hand.map((card: Card, i: number) => (
                            <span key={i}>{card.rank}{suitSymbols[card.suit]} </span>
                          ))}
                        </div>
                      )
                    ))}
                  </div>
                </div>
                <Button
                  data-testid="button-new-game"
                  onClick={() => {
                    setGameId(null);
                    setShowPlayerSelect(true);
                  }}
                  className="w-full"
                  size="sm"
                >
                  新しいゲーム
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
};

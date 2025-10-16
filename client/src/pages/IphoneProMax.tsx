import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { type GameState, type Card, type PlayerAction } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Slider } from '@/components/ui/slider';
import { User, Menu, MessageSquare } from 'lucide-react';

const suitSymbols = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠'
};

const suitColors = {
  hearts: 'text-red-500',
  diamonds: 'text-red-500',
  clubs: 'text-black',
  spades: 'text-black'
};

function CardComponent({ card, large = false }: { card: Card, large?: boolean }) {
  const isLarge = large;
  const sizeClasses = isLarge ? "w-14 h-20" : "w-10 h-14";
  const cornerSize = isLarge ? "text-sm" : "text-[10px]";
  const centerSize = isLarge ? "text-3xl" : "text-xl";
  
  const getCenterSymbols = () => {
    const symbol = suitSymbols[card.suit];
    const color = suitColors[card.suit];
    const size = centerSize;
    
    // 数字カード用の配置パターン
    const patterns: { [key: string]: JSX.Element } = {
      'A': <div className={`${size} ${color} font-bold`}>{symbol}</div>,
      '2': (
        <div className="flex flex-col justify-between h-full py-4">
          <div className={`${size} ${color}`}>{symbol}</div>
          <div className={`${size} ${color} rotate-180`}>{symbol}</div>
        </div>
      ),
      '3': (
        <div className="flex flex-col justify-between h-full py-3">
          <div className={`${size} ${color}`}>{symbol}</div>
          <div className={`${size} ${color}`}>{symbol}</div>
          <div className={`${size} ${color} rotate-180`}>{symbol}</div>
        </div>
      ),
      '4': (
        <div className="grid grid-cols-2 gap-x-4 h-full items-center px-2">
          <div className={`${size} ${color}`}>{symbol}</div>
          <div className={`${size} ${color}`}>{symbol}</div>
          <div className={`${size} ${color} rotate-180`}>{symbol}</div>
          <div className={`${size} ${color} rotate-180`}>{symbol}</div>
        </div>
      ),
      '5': (
        <div className="relative h-full">
          <div className="grid grid-cols-2 gap-x-4 h-full items-center px-2">
            <div className={`${size} ${color}`}>{symbol}</div>
            <div className={`${size} ${color}`}>{symbol}</div>
            <div className={`${size} ${color} rotate-180`}>{symbol}</div>
            <div className={`${size} ${color} rotate-180`}>{symbol}</div>
          </div>
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${size} ${color}`}>{symbol}</div>
        </div>
      ),
    };
    
    // J, Q, K はシンプルに中央に大きく表示
    if (['J', 'Q', 'K'].includes(card.rank)) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className={`text-4xl ${color} font-bold`}>{card.rank}</div>
        </div>
      );
    }
    
    return patterns[card.rank] || <div className={`${size} ${color}`}>{symbol}</div>;
  };
  
  return (
    <div className={`bg-white rounded-sm ${sizeClasses} border-2 border-gray-300 relative shadow-md`} style={{boxShadow: '0 2px 4px rgba(0,0,0,0.1)'}}>
      {/* 左上 */}
      <div className="absolute top-1 left-1 flex flex-col items-center leading-none">
        <div className={`${cornerSize} font-bold ${suitColors[card.suit]}`} style={{fontFamily: 'serif'}}>
          {card.rank}
        </div>
        <div className={`${cornerSize} ${suitColors[card.suit]}`}>
          {suitSymbols[card.suit]}
        </div>
      </div>
      
      {/* 右上 */}
      <div className="absolute top-1 right-1 flex flex-col items-center leading-none">
        <div className={`${cornerSize} font-bold ${suitColors[card.suit]}`} style={{fontFamily: 'serif'}}>
          {card.rank}
        </div>
        <div className={`${cornerSize} ${suitColors[card.suit]}`}>
          {suitSymbols[card.suit]}
        </div>
      </div>
      
      {/* 左下（反転） */}
      <div className="absolute bottom-1 left-1 flex flex-col items-center leading-none rotate-180">
        <div className={`${cornerSize} font-bold ${suitColors[card.suit]}`} style={{fontFamily: 'serif'}}>
          {card.rank}
        </div>
        <div className={`${cornerSize} ${suitColors[card.suit]}`}>
          {suitSymbols[card.suit]}
        </div>
      </div>
      
      {/* 右下（反転） */}
      <div className="absolute bottom-1 right-1 flex flex-col items-center leading-none rotate-180">
        <div className={`${cornerSize} font-bold ${suitColors[card.suit]}`} style={{fontFamily: 'serif'}}>
          {card.rank}
        </div>
        <div className={`${cornerSize} ${suitColors[card.suit]}`}>
          {suitSymbols[card.suit]}
        </div>
      </div>
      
      {/* 中央の記号配置 */}
      <div className="absolute inset-0 flex items-center justify-center px-2">
        {getCenterSymbols()}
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
      { top: '4%', left: '30%', transform: 'translate(-50%, 0)' },
      { top: '4%', left: '70%', transform: 'translate(-50%, 0)' },
      { top: '18%', left: '12%', transform: 'translate(-50%, 0)' },
      { top: '18%', left: '88%', transform: 'translate(-50%, 0)' },
      { top: '35%', left: '12%', transform: 'translate(-50%, 0)' },
      { top: '35%', left: '88%', transform: 'translate(-50%, 0)' },
      { top: '58%', left: '12%', transform: 'translate(-50%, 0)' },
      { top: '58%', left: '88%', transform: 'translate(-50%, 0)' },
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
                <div className="flex items-center gap-1 mb-1">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg ${opp.folded ? 'opacity-50' : ''}`}>
                    <User className="w-6 h-6 text-white" />
                  </div>
                  {opp.hand.length > 0 && !opp.folded && (
                    <div className="flex gap-0.5">
                      <CardBack />
                      <CardBack />
                    </div>
                  )}
                </div>
                <div className={`bg-black/70 text-white px-2 py-1 rounded text-center ${opp.folded ? 'opacity-50' : ''}`}>
                  <div className="text-xs font-semibold">{opp.name}</div>
                  <div className="text-[10px]">チップ: {opp.chips}</div>
                </div>
                {opp.folded && (
                  <div className="text-red-500 text-xs font-bold mt-1">フォールド</div>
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
            
            <div className="bg-black/70 text-white px-6 py-2 rounded-full text-xl font-bold">
              ポット: {game.pot}
            </div>
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4">
            <div className="flex flex-col items-center mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-xl ${player?.folded ? 'opacity-50' : ''}`}>
                  <User className="w-8 h-8 text-white" />
                </div>
                {player && player.hand.length > 0 && (
                  <div className="flex gap-2">
                    {player.hand.map((card, i) => (
                      <CardComponent key={i} card={card} />
                    ))}
                  </div>
                )}
              </div>
              
              <div className="bg-black/70 text-white px-4 py-2 rounded-lg text-center">
                <div className="text-sm font-semibold">あなた</div>
                <div className="text-xs">チップ: {player?.chips} | ベット: {player?.currentBet}</div>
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
                        <span className="text-white text-xs">額:</span>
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

import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { type GameState, type Card, type PlayerAction } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Slider } from '@/components/ui/slider';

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

function CardComponent({ card }: { card: Card }) {
  return (
    <div className="bg-white rounded-lg shadow-lg p-2 w-14 h-20 flex flex-col items-center justify-center border-2 border-gray-300">
      <div className={`text-2xl font-bold ${suitColors[card.suit]}`}>
        {card.rank}
      </div>
      <div className={`text-2xl ${suitColors[card.suit]}`}>
        {suitSymbols[card.suit]}
      </div>
    </div>
  );
}

export const IphoneProMax = (): JSX.Element => {
  const [gameId, setGameId] = useState<string | null>(null);
  const [raiseAmount, setRaiseAmount] = useState(50);

  const createGameMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/game');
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
    if (!gameId) {
      createGameMutation.mutate();
    }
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
      { top: '15%', left: '50%', transform: 'translate(-50%, 0)' },
      { top: '20%', left: '75%', transform: 'translate(-50%, 0)' },
      { top: '40%', left: '85%', transform: 'translate(-50%, 0)' },
      { top: '60%', left: '85%', transform: 'translate(-50%, 0)' },
      { top: '20%', left: '25%', transform: 'translate(-50%, 0)' },
      { top: '40%', left: '15%', transform: 'translate(-50%, 0)' },
      { top: '60%', left: '15%', transform: 'translate(-50%, 0)' },
      { top: '75%', left: '25%', transform: 'translate(-50%, 0)' },
      { top: '75%', left: '75%', transform: 'translate(-50%, 0)' }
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
          {opponents.map((opp, idx) => {
            const position = getPlayerPosition(idx, opponents.length);
            return (
              <div
                key={opp.id}
                className="absolute flex flex-col items-center"
                style={position}
              >
                <div className={`bg-black/70 text-white px-3 py-1 rounded-lg mb-1 ${opp.folded ? 'opacity-50' : ''}`}>
                  <div className="text-xs font-semibold">{opp.name}</div>
                  <div className="text-[10px]">チップ: {opp.chips}</div>
                </div>
                {opp.hand.length > 0 && !opp.folded && (
                  <div className="flex gap-1">
                    <div className="bg-gray-700 rounded w-8 h-11"></div>
                    <div className="bg-gray-700 rounded w-8 h-11"></div>
                  </div>
                )}
                {opp.folded && (
                  <div className="text-red-500 text-xs font-bold">フォールド</div>
                )}
              </div>
            );
          })}

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3">
            {game.communityCards.length > 0 && (
              <div className="flex gap-2 mb-2">
                {game.communityCards.map((card, i) => (
                  <CardComponent key={i} card={card} />
                ))}
              </div>
            )}
            
            <div className="bg-black/70 text-white px-6 py-2 rounded-full text-xl font-bold">
              ポット: {game.pot}
            </div>

            <div className="text-white text-center bg-black/50 px-4 py-1 rounded-lg">
              {game.phase === 'betting' && 'プリフロップ'}
              {game.phase === 'flop' && 'フロップ'}
              {game.phase === 'turn' && 'ターン'}
              {game.phase === 'river' && 'リバー'}
              {game.phase === 'showdown' && 'ショーダウン'}
            </div>
          </div>

          <div className="absolute bottom-[18%] left-1/2 -translate-x-1/2 w-full max-w-md px-4">
            {player && player.hand.length > 0 && (
              <div className="flex gap-2 justify-center mb-3">
                {player.hand.map((card, i) => (
                  <CardComponent key={i} card={card} />
                ))}
              </div>
            )}
            
            <div className="bg-black/70 text-white px-4 py-2 rounded-lg mb-3 text-center">
              <div className="text-sm font-semibold">あなた</div>
              <div className="text-xs">チップ: {player?.chips} | ベット: {player?.currentBet}</div>
            </div>

            {!player?.folded && game.phase !== 'showdown' && (
              <div className="space-y-2">
                <div className="flex gap-2 justify-center">
                  <Button
                    data-testid="button-fold"
                    onClick={() => handleAction('fold')}
                    disabled={actionMutation.isPending}
                    variant="destructive"
                    size="sm"
                  >
                    フォールド
                  </Button>
                  {canCheck && (
                    <Button
                      data-testid="button-check"
                      onClick={() => handleAction('check')}
                      disabled={actionMutation.isPending}
                      variant="secondary"
                      size="sm"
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
                    >
                      コール ({game.currentBet - (player?.currentBet || 0)})
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Slider
                    value={[raiseAmount]}
                    onValueChange={(value) => setRaiseAmount(value[0])}
                    min={10}
                    max={Math.min(player?.chips || 0, 500)}
                    step={10}
                    className="flex-1"
                  />
                  <Button
                    data-testid="button-raise"
                    onClick={() => handleAction('raise')}
                    disabled={actionMutation.isPending}
                    size="sm"
                    className="min-w-24"
                  >
                    レイズ {raiseAmount}
                  </Button>
                </div>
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
                    createGameMutation.mutate();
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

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
  const opponent = game?.players.find(p => p.id === '2');
  const canCheck = game?.currentBet === 0 || player?.currentBet === game?.currentBet;
  const canCall = (game?.currentBet ?? 0) > 0 && player?.currentBet !== game?.currentBet;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-green-900">
      <img
        className="absolute inset-0 w-full h-full object-cover"
        alt="Poker in Japan background"
        src="/figmaAssets/無題 (コピー)_1760567970284.png"
      />
      
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-2xl">読み込み中...</div>
        </div>
      ) : game && (
        <div className="absolute inset-0 flex flex-col">
          <div className="flex-1 flex flex-col items-center justify-between p-4">
            <div className="w-full">
              <div className="bg-black/60 text-white p-3 rounded-lg mb-4">
                <div className="text-sm">AI - チップ: {opponent?.chips}</div>
              </div>
              {opponent && opponent.hand.length > 0 && (
                <div className="flex gap-2 justify-center">
                  <div className="bg-gray-700 rounded-lg w-14 h-20"></div>
                  <div className="bg-gray-700 rounded-lg w-14 h-20"></div>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center gap-3">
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

            <div className="w-full">
              {player && player.hand.length > 0 && (
                <div className="flex gap-2 justify-center mb-4">
                  {player.hand.map((card, i) => (
                    <CardComponent key={i} card={card} />
                  ))}
                </div>
              )}
              
              <div className="bg-black/60 text-white p-3 rounded-lg mb-4">
                <div className="text-sm">あなた - チップ: {player?.chips}</div>
                <div className="text-xs mt-1">現在のベット: {player?.currentBet}</div>
              </div>

              {!player?.folded && game.phase !== 'showdown' && (
                <div className="space-y-3">
                  <div className="flex gap-2 justify-center">
                    <Button
                      data-testid="button-fold"
                      onClick={() => handleAction('fold')}
                      disabled={actionMutation.isPending}
                      variant="destructive"
                      className="flex-1"
                    >
                      フォールド
                    </Button>
                    {canCheck && (
                      <Button
                        data-testid="button-check"
                        onClick={() => handleAction('check')}
                        disabled={actionMutation.isPending}
                        variant="secondary"
                        className="flex-1"
                      >
                        チェック
                      </Button>
                    )}
                    {canCall && (
                      <Button
                        data-testid="button-call"
                        onClick={() => handleAction('call')}
                        disabled={actionMutation.isPending}
                        className="flex-1"
                      >
                        コール ({game.currentBet - (player?.currentBet || 0)})
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm">レイズ:</span>
                      <Slider
                        value={[raiseAmount]}
                        onValueChange={(value) => setRaiseAmount(value[0])}
                        min={10}
                        max={Math.min(player?.chips || 0, 500)}
                        step={10}
                        className="flex-1"
                      />
                      <span className="text-white text-sm w-12">{raiseAmount}</span>
                    </div>
                    <Button
                      data-testid="button-raise"
                      onClick={() => handleAction('raise')}
                      disabled={actionMutation.isPending}
                      className="w-full"
                      variant="default"
                    >
                      レイズ
                    </Button>
                  </div>
                </div>
              )}

              {game.phase === 'showdown' && (
                <div className="text-center space-y-3">
                  <div className="bg-black/70 text-white p-4 rounded-lg">
                    <div className="text-lg font-bold mb-2">ゲーム終了</div>
                    {player && opponent && (
                      <div className="space-y-2">
                        {player.hand.length > 0 && (
                          <div className="text-sm">
                            <div>あなたの手札:</div>
                            <div className="flex gap-1 justify-center mt-1">
                              {player.hand.map((card, i) => (
                                <div key={i} className="text-xs">
                                  {card.rank}{suitSymbols[card.suit]}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {opponent.hand.length > 0 && (
                          <div className="text-sm">
                            <div>AIの手札:</div>
                            <div className="flex gap-1 justify-center mt-1">
                              {opponent.hand.map((card, i) => (
                                <div key={i} className="text-xs">
                                  {card.rank}{suitSymbols[card.suit]}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <Button
                    data-testid="button-new-game"
                    onClick={() => {
                      setGameId(null);
                      createGameMutation.mutate();
                    }}
                    className="w-full"
                  >
                    新しいゲーム
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

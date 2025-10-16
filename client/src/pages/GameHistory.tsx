import { useQuery } from '@tanstack/react-query';
import { type GameState } from '@shared/schema';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy } from 'lucide-react';
import { useEffect } from 'react';

export default function GameHistory() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      setLocation('/login');
    }
  }, []);

  const { data: games, isLoading } = useQuery<GameState[]>({
    queryKey: ['/api/games'],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 flex items-center justify-center">
        <div className="text-white text-xl">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/">
            <Button 
              variant="outline" 
              size="sm"
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              戻る
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-white">ゲーム履歴</h1>
        </div>

        <div className="space-y-4">
          {games && games.length === 0 && (
            <div className="text-white text-center py-12">
              まだゲームがありません
            </div>
          )}
          
          {games && games.map((game) => (
            <Link key={game.id} href={`/game/${game.id}`}>
              <div 
                className="bg-white/10 backdrop-blur-sm rounded-lg p-4 hover:bg-white/20 transition-colors cursor-pointer"
                data-testid={`card-game-${game.id}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white font-semibold text-lg">
                      {game.phase === 'showdown' ? '完了' : '進行中'}
                    </div>
                    <div className="text-white/70 text-sm mt-1">
                      プレイヤー数: {game.players.length}
                    </div>
                  </div>
                  
                  {game.winnerId && (
                    <div className="flex items-center gap-2 bg-yellow-500/20 px-3 py-1.5 rounded-full">
                      <Trophy className="w-4 h-4 text-yellow-400" />
                      <span className="text-yellow-400 font-semibold text-sm">
                        {game.players.find(p => p.id === game.winnerId)?.name}
                      </span>
                    </div>
                  )}
                  
                  {game.winnerHand && (
                    <div className="text-white/90 text-sm bg-purple-500/20 px-3 py-1 rounded-full">
                      {game.winnerHand}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

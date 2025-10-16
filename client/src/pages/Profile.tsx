import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, User as UserIcon } from 'lucide-react';
import { Link } from 'wouter';
import type { User } from '@shared/schema';

export default function Profile() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('');

  const userId = localStorage.getItem('userId');

  useEffect(() => {
    if (!userId) {
      setLocation('/login');
    }
  }, [userId]);

  const { data: user } = useQuery<User>({
    queryKey: ['/api/user', userId],
    enabled: !!userId,
  });

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || user.username || '');
      setAvatar(user.avatar || '');
    }
  }, [user]);

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('PATCH', `/api/user/${userId}/profile`, {
        displayName: displayName || null,
        avatar: avatar || null,
      });
      const data = await response.json();
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', userId] });
      toast({ title: '保存成功', description: 'プロフィールを更新しました' });
    },
    onError: (error: any) => {
      toast({ title: 'エラー', description: error.message || 'プロフィールの更新に失敗しました', variant: 'destructive' });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 p-4">
      <div className="max-w-2xl mx-auto">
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
          <h1 className="text-3xl font-bold text-white">プロフィール編集</h1>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
          <div className="flex flex-col items-center mb-6">
            {avatar ? (
              <img 
                src={avatar} 
                alt="Avatar" 
                className="w-24 h-24 rounded-full object-cover border-4 border-white/20"
                data-testid="img-avatar-preview"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center border-4 border-white/20">
                <UserIcon className="w-12 h-12 text-white" />
              </div>
            )}
            <p className="text-white mt-2 text-sm">ユーザー名: {user?.username}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-white text-sm mb-2 block">表示名</label>
              <Input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="bg-white/20 text-white border-white/30"
                placeholder="表示名を入力"
                data-testid="input-displayname"
              />
              <p className="text-white/60 text-xs mt-1">空欄の場合、ユーザー名が表示されます</p>
            </div>
            
            <div>
              <label className="text-white text-sm mb-2 block">アバター画像URL</label>
              <Input
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                className="bg-white/20 text-white border-white/30"
                placeholder="https://example.com/avatar.jpg"
                data-testid="input-avatar"
              />
              <p className="text-white/60 text-xs mt-1">画像のURLを入力してください</p>
            </div>

            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800"
              disabled={updateProfileMutation.isPending}
              data-testid="button-save"
            >
              {updateProfileMutation.isPending ? '保存中...' : '保存'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

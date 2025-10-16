import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/auth/login', { username, password });
      const data = await response.json();
      return data;
    },
    onSuccess: (user) => {
      localStorage.setItem('userId', user.id);
      localStorage.setItem('username', user.username);
      toast({ title: 'ログイン成功', description: `ようこそ、${user.username}さん！` });
      setLocation('/');
    },
    onError: (error: any) => {
      toast({ title: 'エラー', description: error.message || 'ログインに失敗しました', variant: 'destructive' });
    }
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/auth/register', { username, password });
      const data = await response.json();
      return data;
    },
    onSuccess: (user) => {
      localStorage.setItem('userId', user.id);
      localStorage.setItem('username', user.username);
      toast({ title: '登録成功', description: `ようこそ、${user.username}さん！` });
      setLocation('/');
    },
    onError: (error: any) => {
      toast({ title: 'エラー', description: error.message || '登録に失敗しました', variant: 'destructive' });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) {
      registerMutation.mutate();
    } else {
      loginMutation.mutate();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-white mb-6 text-center">
          {isRegister ? '新規登録' : 'ログイン'}
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-white text-sm mb-2 block">ユーザー名</label>
            <Input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="bg-white/20 text-white border-white/30"
              required
              data-testid="input-username"
            />
          </div>
          
          <div>
            <label className="text-white text-sm mb-2 block">パスワード</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-white/20 text-white border-white/30"
              required
              data-testid="input-password"
            />
          </div>

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800"
            disabled={loginMutation.isPending || registerMutation.isPending}
            data-testid="button-submit"
          >
            {(loginMutation.isPending || registerMutation.isPending) ? '処理中...' : (isRegister ? '登録' : 'ログイン')}
          </Button>
        </form>

        <div className="mt-4 text-center">
          <button
            onClick={() => setIsRegister(!isRegister)}
            className="text-white/70 hover:text-white text-sm"
            data-testid="button-toggle"
          >
            {isRegister ? 'すでにアカウントをお持ちの方はこちら' : '新規登録はこちら'}
          </button>
        </div>
      </div>
    </div>
  );
}

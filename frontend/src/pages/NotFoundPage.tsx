import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--bg))] p-6">
      <div className="text-center max-w-md animate-slide-up">
        <div className="text-8xl font-black text-[hsl(var(--primary)/0.15)] mb-6 select-none leading-none">
          404
        </div>
        <h1 className="text-2xl font-bold text-[hsl(var(--fg))] mb-3">Страница не найдена</h1>
        <p className="text-sm text-[hsl(var(--fg-muted))] mb-8 leading-relaxed">
          Запрошенная страница не существует или была перемещена.
          Проверьте URL или вернитесь на главную.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button asChild variant="outline">
            <Link to="-1" onClick={(e) => { e.preventDefault(); window.history.back(); }}>
              <ArrowLeft className="h-4 w-4" />
              Назад
            </Link>
          </Button>
          <Button asChild>
            <Link to="/dashboard">
              <Home className="h-4 w-4" />
              На главную
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

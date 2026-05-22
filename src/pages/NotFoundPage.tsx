import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <p className="text-6xl font-bold text-grigio-200">404</p>
      <h1 className="mt-4 text-xl font-semibold">Page introuvable</h1>
      <Link to="/dashboard" className="mt-6 inline-block">
        <Button variant="primary">Retour au tableau de bord</Button>
      </Link>
    </div>
  );
}

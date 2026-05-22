import { Card } from '@/components/ui/Card';

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <Card>
      <h1 className="text-2xl font-bold text-nero">{title}</h1>
      <p className="mt-2 text-grigio-500">
        Page en cours d&apos;implémentation-prochaine itération (Prompt B).
      </p>
    </Card>
  );
}

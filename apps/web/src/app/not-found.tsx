import Link from "next/link";
import { Button, Card } from "@busride/ui";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md space-y-4 p-8 text-center">
        <p className="font-mono text-4xl font-extrabold text-primary">404</p>
        <h1 className="text-xl font-bold text-foreground">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Button asChild>
          <Link href="/">Back to BusRide</Link>
        </Button>
      </Card>
    </div>
  );
}

import Link from "next/link";
import { Wrench } from "lucide-react";
import { BusRideLogo, Button, Card } from "@busride/ui";

export default function MaintenancePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md space-y-5 p-8 text-center">
        <div className="mx-auto flex justify-center">
          <BusRideLogo />
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Wrench className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-foreground">Scheduled Maintenance</h1>
          <p className="text-sm text-muted-foreground">
            BusRide is undergoing a quick scheduled upgrade. Live bus tracking will resume shortly.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">Back to Hub</Link>
        </Button>
      </Card>
    </div>
  );
}

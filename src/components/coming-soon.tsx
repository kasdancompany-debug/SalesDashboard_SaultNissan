import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="mx-auto w-full max-w-[1400px] pb-10">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This section is ready for deeper buildout and data wiring.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

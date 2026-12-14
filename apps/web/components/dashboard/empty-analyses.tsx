"use client";
import Link from "next/link";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyAnalyses({
  message = "No analyses yet. Upload your first resume!",
}: {
  message?: string;
}) {
  return (
    <Card className="border-dashed bg-card text-card-foreground">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <FileText className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">{message}</p>
        <Button asChild>
          <Link href="/upload">Upload a resume</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

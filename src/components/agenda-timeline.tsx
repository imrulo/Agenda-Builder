"use client";

import { Calendar, Clock, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { MeetingAgenda } from "@/lib/types";
import { cn } from "@/lib/utils";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

interface AgendaTimelineProps {
  agenda: MeetingAgenda | null;
}

export function AgendaTimeline({ agenda }: AgendaTimelineProps) {
  if (!agenda) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-background p-8">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Calendar className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight">
            Your meeting timeline will appear here
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload a document on the left — we&apos;ll extract stakeholders, topics, and
            time blocks into a visual agenda.
          </p>
        </div>
      </main>
    );
  }

  const endTime =
    agenda.topics[agenda.topics.length - 1]?.endTime ?? agenda.startTime;

  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-background">
      <header className="shrink-0 border-b bg-card/50 px-8 py-6 backdrop-blur-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Meeting agenda
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">{agenda.title}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {agenda.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {agenda.startTime} – {endTime}
              </span>
              <Badge variant="secondary">{agenda.totalDurationMinutes} min total</Badge>
              {agenda.sourceFileName && (
                <Badge variant="outline" className="font-normal">
                  from {agenda.sourceFileName}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <Separator className="my-5" />

        <section>
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-medium">Stakeholders</h3>
            <Badge variant="secondary" className="ml-1 font-normal">
              {agenda.stakeholders.length}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {agenda.stakeholders.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 shadow-sm"
              >
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary/10 text-[10px] text-primary">
                    {initials(s.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-none">{s.name}</p>
                  {(s.role || s.email) && (
                    <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                      {s.role ?? s.email}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <h3 className="mb-6 text-sm font-medium text-muted-foreground">
          Timeline — topics & time
        </h3>

        <div className="relative mx-auto max-w-3xl">
          <div
            className="absolute left-[4.25rem] top-2 bottom-2 w-px bg-border"
            aria-hidden
          />

          <ul className="space-y-0">
            {agenda.topics.map((topic, index) => (
              <li key={topic.id} className="relative flex gap-6 pb-8 last:pb-0">
                <div className="w-16 shrink-0 pt-1 text-right">
                  <p className="text-sm font-semibold tabular-nums text-foreground">
                    {topic.startTime}
                  </p>
                  <p className="text-[10px] tabular-nums text-muted-foreground">
                    {topic.endTime}
                  </p>
                </div>

                <div
                  className={cn(
                    "relative z-10 mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 border-background ring-2",
                    index === 0 ? "bg-primary ring-primary" : "bg-muted-foreground/40 ring-muted-foreground/30"
                  )}
                />

                <Card className="flex-1 shadow-sm transition-shadow hover:shadow-md">
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h4 className="font-medium leading-snug">{topic.title}</h4>
                      <Badge className="shrink-0 tabular-nums">
                        {topic.durationMinutes} min
                      </Badge>
                    </div>
                    {topic.description && (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {topic.description}
                      </p>
                    )}
                    {topic.owner && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Lead: <span className="font-medium text-foreground">{topic.owner}</span>
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}

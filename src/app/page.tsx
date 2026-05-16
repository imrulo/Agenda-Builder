"use client";

import { useState } from "react";
import { AgendaTimeline } from "@/components/agenda-timeline";
import { UploadPanel } from "@/components/upload-panel";
import type { MeetingAgenda } from "@/lib/types";

export default function Home() {
  const [agenda, setAgenda] = useState<MeetingAgenda | null>(null);

  return (
    <div className="flex h-screen overflow-hidden">
      <UploadPanel onAgendaGenerated={setAgenda} />
      <AgendaTimeline agenda={agenda} />
    </div>
  );
}

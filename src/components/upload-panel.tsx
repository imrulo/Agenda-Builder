"use client";

import { useCallback, useRef, useState } from "react";
import { FileText, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ACCEPTED_FILE_TYPES, extractTextFromFile } from "@/lib/document-parser";
import { generateAgendaFromText } from "@/lib/agenda-generator";
import type { MeetingAgenda } from "@/lib/types";
import { cn } from "@/lib/utils";

interface UploadPanelProps {
  onAgendaGenerated: (agenda: MeetingAgenda) => void;
}

export function UploadPanel({ onAgendaGenerated }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState("09:00");
  const [duration, setDuration] = useState("60");

  const processFile = useCallback(
    async (selected: File) => {
      setError(null);
      setLoading(true);
      setFile(selected);
      try {
        const text = await extractTextFromFile(selected);
        const agenda = generateAgendaFromText(text, {
          fileName: selected.name,
          startTime,
          durationMinutes: parseInt(duration, 10),
        });
        onAgendaGenerated(agenda);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to parse document");
      } finally {
        setLoading(false);
      }
    },
    [onAgendaGenerated, startTime, duration]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) void processFile(dropped);
    },
    [processFile]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) void processFile(selected);
  };

  const regenerate = () => {
    if (file) void processFile(file);
  };

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-r bg-card">
      <div className="border-b px-5 py-4">
        <h1 className="text-lg font-semibold tracking-tight">Agenda Builder</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Upload a doc to generate a timed meeting agenda
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <Card className="border-dashed shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Document</CardTitle>
            <CardDescription className="text-xs">
              PDF, Word, Markdown, or plain text
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 transition-colors",
                dragOver
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"
              )}
            >
              {loading ? (
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              ) : (
                <Upload className="h-8 w-8 text-muted-foreground" />
              )}
              <p className="mt-3 text-center text-sm font-medium">
                Drop file or click to browse
              </p>
              <p className="mt-1 text-center text-xs text-muted-foreground">
                .pdf, .docx, .md, .txt
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_FILE_TYPES}
              className="hidden"
              onChange={handleFileChange}
            />

            {file && (
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {file.name}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setError(null);
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}

            {error && (
              <p className="text-xs text-destructive">{error}</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Meeting settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="start-time">Start time</Label>
              <Input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                  <SelectItem value="120">2 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              className="w-full"
              disabled={!file || loading}
              onClick={regenerate}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Building agenda…
                </>
              ) : (
                "Regenerate agenda"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Separator />
      <p className="px-4 py-3 text-[10px] leading-relaxed text-muted-foreground">
        Topics and stakeholders are inferred from headings, bullets, emails, and attendee sections in your document.
      </p>
    </aside>
  );
}

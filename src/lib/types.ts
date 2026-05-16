export interface Stakeholder {
  id: string;
  name: string;
  role?: string;
  email?: string;
}

export interface AgendaTopic {
  id: string;
  title: string;
  description?: string;
  durationMinutes: number;
  startTime: string;
  endTime: string;
  owner?: string;
}

export interface MeetingAgenda {
  title: string;
  date: string;
  startTime: string;
  totalDurationMinutes: number;
  stakeholders: Stakeholder[];
  topics: AgendaTopic[];
  sourceFileName?: string;
}

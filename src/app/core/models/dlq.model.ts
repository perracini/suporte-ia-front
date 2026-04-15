export interface DlqEntryResponse {
  ticketId: string;
  ticketType: string;
  title: string | null;
  createdBy: string;
  enqueuedAt: string;
}

export interface DlqReplayResponse {
  replayed: number;
}

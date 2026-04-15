import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DlqEntryResponse, DlqReplayResponse } from '../models/dlq.model';

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/v1/admin`;

  listDlq(): Observable<DlqEntryResponse[]> {
    return this.http.get<DlqEntryResponse[]>(`${this.base}/dlq`);
  }

  replayDlq(): Observable<DlqReplayResponse> {
    return this.http.post<DlqReplayResponse>(`${this.base}/dlq/replay`, {});
  }
}

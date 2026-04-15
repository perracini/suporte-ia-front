import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateBugRequest,
  CreateFeatureRequest,
  CreateQuestionRequest,
  Page,
  TicketFilter,
  TicketResponse,
  UpdateStatusRequest
} from '../models/ticket.model';

@Injectable({ providedIn: 'root' })
export class TicketsApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/v1/tickets`;

  list(filter: TicketFilter, page: number, size: number, sort = 'createdAt,desc'): Observable<Page<TicketResponse>> {
    let params = new HttpParams().set('page', page).set('size', size).set('sort', sort);
    if (filter.status) params = params.set('status', filter.status);
    if (filter.priority) params = params.set('priority', filter.priority);
    if (filter.type) params = params.set('type', filter.type);
    return this.http.get<Page<TicketResponse>>(this.base, { params });
  }

  get(id: string): Observable<TicketResponse> {
    return this.http.get<TicketResponse>(`${this.base}/${id}`);
  }

  createBug(req: CreateBugRequest): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.base}/bugs`, req);
  }

  createFeature(req: CreateFeatureRequest): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.base}/features`, req);
  }

  createQuestion(req: CreateQuestionRequest): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.base}/questions`, req);
  }

  assume(id: string): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.base}/${id}/assume`, {});
  }

  updateStatus(id: string, req: UpdateStatusRequest): Observable<TicketResponse> {
    return this.http.patch<TicketResponse>(`${this.base}/${id}/status`, req);
  }
}

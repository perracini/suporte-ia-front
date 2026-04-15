import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CommentResponse, CreateCommentRequest } from '../models/comment.model';
import { Page } from '../models/ticket.model';

@Injectable({ providedIn: 'root' })
export class CommentsApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/v1/tickets`;

  list(ticketId: string, page = 0, size = 50): Observable<Page<CommentResponse>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', 'createdAt,asc');
    return this.http.get<Page<CommentResponse>>(`${this.base}/${ticketId}/comments`, { params });
  }

  create(ticketId: string, req: CreateCommentRequest): Observable<CommentResponse> {
    return this.http.post<CommentResponse>(`${this.base}/${ticketId}/comments`, req);
  }
}

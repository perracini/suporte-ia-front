export interface CommentResponse {
  id: string;
  ticketId: string;
  authorId: string;
  authorUsername: string;
  body: string;
  internal: boolean;
  createdAt: string;
}

export interface CreateCommentRequest {
  body: string;
  internal: boolean;
}

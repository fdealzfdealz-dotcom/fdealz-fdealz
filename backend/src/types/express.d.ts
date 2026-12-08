export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      rawBody?: Buffer;
      user?: AuthenticatedUser;
    }
  }
}

import type { Request, Response, NextFunction } from 'express'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ success: false, error: err.message })
    return
  }

  if (err instanceof Error) {
    // eslint-disable-next-line no-console
    console.error('[errorHandler]', err)
    res.status(500).json({ success: false, error: err.message || 'Internal server error' })
    return
  }

  res.status(500).json({ success: false, error: 'Internal server error' })
}

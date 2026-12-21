declare module '../../../server/app.mjs' {
  import type { IncomingMessage, ServerResponse } from 'node:http'
  export type ExpressHandler = (req: IncomingMessage, res: ServerResponse) => void
  export function createApiApp(opts?: { mode?: 'docker' | 'vercel' }): ExpressHandler
}

declare module '../../../server/db.mjs' {
  export const hasDatabase: boolean
  export function catalogue(admin?: boolean): Promise<Record<string, unknown>>
}

declare module '../../../server/content.mjs' {
  export function settingsData(): Promise<Record<string, unknown>>
}

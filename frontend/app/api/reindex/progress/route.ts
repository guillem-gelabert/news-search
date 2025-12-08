// Simple in-memory progress store (resets on server restart)
let reindexProgress: { current: number; total: number; status: 'idle' | 'running' | 'complete' | 'error'; error?: string } = {
  current: 0,
  total: 0,
  status: 'idle'
}

export function getProgress() {
  return reindexProgress
}

export function setProgress(progress: typeof reindexProgress) {
  reindexProgress = progress
}

export function resetProgress() {
  reindexProgress = { current: 0, total: 0, status: 'idle' }
}

export async function GET() {
  return Response.json(reindexProgress)
}


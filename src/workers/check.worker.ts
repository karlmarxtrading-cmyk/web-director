import { finalize } from '../compiler/compile.ts'
import type { CheckRequest, CheckResponse } from './protocol.ts'

self.onmessage = (e: MessageEvent<CheckRequest>) => {
  const { requestId, projectId, revision, catalogVersion, project, ctx } = e.data
  const response: CheckResponse = { requestId, projectId, revision, catalogVersion, result: finalize(project, ctx) }
  self.postMessage(response)
}

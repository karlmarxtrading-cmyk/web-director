import type { CheckContext } from '../rules/evaluate.ts'
import type { FinalResult } from '../compiler/compile.ts'
import type { Project } from '../domain/types.ts'

export interface CheckRequest { requestId: number; projectId: string; revision: number; catalogVersion: string; project: Project; ctx: CheckContext }
export interface CheckResponse { requestId: number; projectId: string; revision: number; catalogVersion: string; result: FinalResult }

/**
 * Vercel AI SDK integration for Dewey.
 *
 * Provides `deweyRetrievalTool` and `deweyResearchTool` — ready-to-use AI SDK
 * `tool()` definitions that connect your AI application to a Dewey collection.
 *
 * @example
 * ```ts
 * import { streamText } from 'ai'
 * import { anthropic } from '@ai-sdk/anthropic'
 * import { deweyRetrievalTool } from '@meetdewey/vercel-ai'
 *
 * const result = streamText({
 *   model: anthropic('claude-haiku-4-5-20251001'),
 *   system: 'You are a helpful research assistant.',
 *   messages,
 *   tools: {
 *     search: deweyRetrievalTool({
 *       apiKey: process.env.DEWEY_API_KEY!,
 *       collectionId: process.env.DEWEY_COLLECTION_ID!,
 *     }),
 *   },
 * })
 * ```
 */

export { deweyRetrievalTool } from './tools/retrieval.js'
export { deweyResearchTool } from './tools/research.js'
export type { DeweyRetrievalToolOptions } from './tools/retrieval.js'
export type { DeweyResearchToolOptions } from './tools/research.js'

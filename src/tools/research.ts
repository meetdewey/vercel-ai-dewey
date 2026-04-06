import { DeweyClient } from '@meetdewey/typescript-sdk'
import { tool } from 'ai'
import { z } from 'zod'

export interface DeweyResearchToolOptions {
  /** Dewey project API key (`dwy_live_...` or `dwy_test_...`). */
  apiKey: string
  /** UUID of the Dewey collection to research. */
  collectionId: string
  /**
   * Research depth. Controls how many search iterations Dewey runs internally.
   * - `quick` — fast, single-pass retrieval (0.5 credits)
   * - `balanced` — multi-step retrieval, default (1 credit)
   * - `deep` — thorough multi-document synthesis, requires BYOK (3 credits)
   * - `exhaustive` — comprehensive sweep, requires BYOK (8 credits)
   */
  depth?: 'quick' | 'balanced' | 'deep' | 'exhaustive'
  /**
   * Model to use for generation inside the research loop.
   * Pass a Claude model ID alongside an Anthropic BYOK key, or an OpenAI model
   * ID alongside an OpenAI BYOK key. Defaults to Dewey's managed model.
   */
  model?: string
  /** Dewey API base URL. Override for local development. */
  baseUrl?: string
}

/**
 * Returns a Vercel AI SDK `tool()` that delegates a research question to
 * Dewey's agentic research endpoint.
 *
 * Dewey runs a multi-step tool-call loop internally — searching, reading
 * sections, and synthesising a cited answer — and returns the full response
 * text and source list. Useful when you want a single tool that handles
 * complex, multi-document questions rather than individual retrieval calls.
 *
 * @example
 * ```ts
 * import { streamText } from 'ai'
 * import { anthropic } from '@ai-sdk/anthropic'
 * import { deweyResearchTool } from '@meetdewey/vercel-ai'
 *
 * const result = streamText({
 *   model: anthropic('claude-haiku-4-5-20251001'),
 *   system: 'You are an assistant. Use the research tool for document questions.',
 *   messages,
 *   tools: {
 *     research: deweyResearchTool({
 *       apiKey: process.env.DEWEY_API_KEY!,
 *       collectionId: process.env.DEWEY_COLLECTION_ID!,
 *       depth: 'balanced',
 *     }),
 *   },
 *   maxSteps: 3,
 * })
 * ```
 */
export function deweyResearchTool(options: DeweyResearchToolOptions) {
  const { apiKey, collectionId, depth = 'balanced', model, baseUrl } = options
  const client = new DeweyClient({
    apiKey,
    ...(baseUrl && { baseUrl }),
  })

  return tool({
    description:
      'Run a multi-step agentic research query over the document collection. ' +
      'Dewey searches, reads relevant sections, and returns a cited answer. ' +
      'Use this for complex questions that require synthesising information ' +
      'across multiple documents or sections.',
    parameters: z.object({
      question: z.string().describe('The research question to answer.'),
    }),
    execute: async ({ question }) => {
      let answer = ''
      const sources: Array<{
        filename: string
        sectionTitle: string
        sectionId: string
        documentId: string
      }> = []

      for await (const event of client.research.stream(collectionId, question, {
        depth,
        ...(model && { model }),
      })) {
        if (event.type === 'chunk') {
          answer += event.content
        } else if (event.type === 'done') {
          for (const s of event.sources ?? []) {
            sources.push({
              filename: s.filename,
              sectionTitle: s.sectionTitle,
              sectionId: s.sectionId,
              documentId: s.documentId,
            })
          }
        } else if (event.type === 'error') {
          throw new Error(event.message ?? 'Dewey research failed')
        }
      }

      return { answer, sources }
    },
  })
}

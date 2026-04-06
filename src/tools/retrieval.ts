import { DeweyClient } from '@meetdewey/typescript-sdk'
import { tool } from 'ai'
import { z } from 'zod'

export interface DeweyRetrievalToolOptions {
  /** Dewey project API key (`dwy_live_...` or `dwy_test_...`). */
  apiKey: string
  /** UUID of the Dewey collection to search. */
  collectionId: string
  /** Maximum number of chunks to return (1–50, default 10). */
  limit?: number
  /** Dewey API base URL. Override for local development. */
  baseUrl?: string
}

/**
 * Returns a Vercel AI SDK `tool()` that performs hybrid semantic + keyword
 * search over a Dewey collection.
 *
 * The tool accepts a `query` string and an optional `limit`, calls the Dewey
 * retrieval API, and returns an array of chunk objects with content and
 * citation metadata.
 *
 * @example
 * ```ts
 * import { streamText } from 'ai'
 * import { openai } from '@ai-sdk/openai'
 * import { deweyRetrievalTool } from '@meetdewey/vercel-ai'
 *
 * const result = streamText({
 *   model: openai('gpt-4o-mini'),
 *   system: 'Answer questions using the search tool. Always cite your sources.',
 *   messages,
 *   tools: {
 *     search: deweyRetrievalTool({
 *       apiKey: process.env.DEWEY_API_KEY!,
 *       collectionId: process.env.DEWEY_COLLECTION_ID!,
 *       limit: 8,
 *     }),
 *   },
 *   maxSteps: 5,
 * })
 * ```
 */
export function deweyRetrievalTool(options: DeweyRetrievalToolOptions) {
  const { apiKey, collectionId, limit = 10, baseUrl } = options
  const client = new DeweyClient({
    apiKey,
    ...(baseUrl && { baseUrl }),
  })

  return tool({
    description:
      'Search the document collection for relevant passages using hybrid ' +
      'semantic and keyword search. Returns chunks with content and citation ' +
      'metadata (filename, section title). Call multiple times with different ' +
      'queries to gather comprehensive information.',
    parameters: z.object({
      query: z.string().describe('The search query.'),
      limit: z
        .number()
        .min(1)
        .max(50)
        .optional()
        .describe('Number of results to return (1–50, default 10).'),
    }),
    execute: async ({ query, limit: queryLimit }) => {
      const results = await client.retrieval.query(collectionId, query, {
        limit: queryLimit ?? limit,
      })
      return results.map((r) => ({
        content: r.chunk.content,
        score: r.score,
        filename: r.document.filename,
        sectionTitle: r.section.title,
        sectionLevel: r.section.level,
        documentId: r.document.id,
        sectionId: r.section.id,
      }))
    },
  })
}

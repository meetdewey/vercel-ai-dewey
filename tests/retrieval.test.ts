import { beforeEach, describe, expect, it, jest } from '@jest/globals'

const mockQuery = jest.fn()

jest.unstable_mockModule('@meetdewey/typescript-sdk', () => ({
  DeweyClient: jest.fn().mockImplementation(() => ({
    retrieval: { query: mockQuery },
  })),
}))

const { deweyRetrievalTool } = await import('../src/tools/retrieval.js')

const RESULT = {
  score: 0.92,
  chunk: {
    id: 'ch1',
    content: 'Neural scaling laws govern model performance.',
    position: 0,
    tokenCount: 8,
  },
  section: { id: 'sec1', title: 'Scaling Laws', level: 2 },
  document: { id: 'doc1', filename: 'scaling.pdf' },
}

describe('deweyRetrievalTool', () => {
  beforeEach(() => {
    mockQuery.mockReset()
  })

  it('returns mapped chunks from the retrieval API', async () => {
    mockQuery.mockResolvedValue([RESULT])

    const tool = deweyRetrievalTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
    })
    const results = await tool.execute(
      { query: 'scaling laws' },
      { messages: [], toolCallId: 't1' },
    )

    expect(results).toEqual([
      {
        content: 'Neural scaling laws govern model performance.',
        score: 0.92,
        filename: 'scaling.pdf',
        sectionTitle: 'Scaling Laws',
        sectionLevel: 2,
        documentId: 'doc1',
        sectionId: 'sec1',
      },
    ])
  })

  it('passes default limit from options to the API', async () => {
    mockQuery.mockResolvedValue([RESULT])

    const tool = deweyRetrievalTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
      limit: 5,
    })
    await tool.execute({ query: 'test' }, { messages: [], toolCallId: 't1' })

    expect(mockQuery).toHaveBeenCalledWith('col1', 'test', { limit: 5 })
  })

  it('per-call limit overrides options limit', async () => {
    mockQuery.mockResolvedValue([])

    const tool = deweyRetrievalTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
      limit: 5,
    })
    await tool.execute(
      { query: 'test', limit: 3 },
      { messages: [], toolCallId: 't1' },
    )

    expect(mockQuery).toHaveBeenCalledWith('col1', 'test', { limit: 3 })
  })

  it('returns empty array when no results', async () => {
    mockQuery.mockResolvedValue([])

    const tool = deweyRetrievalTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
    })
    const results = await tool.execute(
      { query: 'nothing here' },
      { messages: [], toolCallId: 't1' },
    )

    expect(results).toEqual([])
  })
})

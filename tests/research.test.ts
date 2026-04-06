import { beforeEach, describe, expect, it, jest } from '@jest/globals'

const mockStream = jest.fn()

jest.unstable_mockModule('@meetdewey/typescript-sdk', () => ({
  DeweyClient: jest.fn().mockImplementation(() => ({
    research: { stream: mockStream },
  })),
}))

const { deweyResearchTool } = await import('../src/tools/research.js')

const SOURCE = {
  chunkId: 'ch1',
  content: 'some content',
  sectionId: 'sec1',
  sectionTitle: 'Introduction',
  sectionLevel: 1,
  documentId: 'doc1',
  filename: 'paper.pdf',
}

async function* makeStream(...events: object[]) {
  for (const e of events) yield e
}

describe('deweyResearchTool', () => {
  beforeEach(() => {
    mockStream.mockReset()
  })

  it('assembles answer from chunk events and returns sources from done event', async () => {
    mockStream.mockReturnValue(
      makeStream(
        { type: 'chunk', content: 'Hello ' },
        { type: 'chunk', content: 'world.' },
        { type: 'done', sessionId: 'sess1', sources: [SOURCE] },
      ),
    )

    const tool = deweyResearchTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
    })
    const result = await tool.execute(
      { question: 'What is X?' },
      { messages: [], toolCallId: 't1' },
    )

    expect(result).toEqual({
      answer: 'Hello world.',
      sources: [
        {
          filename: 'paper.pdf',
          sectionTitle: 'Introduction',
          sectionId: 'sec1',
          documentId: 'doc1',
        },
      ],
    })
  })

  it('passes depth and model options to the stream', async () => {
    mockStream.mockReturnValue(
      makeStream({ type: 'done', sessionId: 'sess1', sources: [] }),
    )

    const tool = deweyResearchTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
      depth: 'deep',
      model: 'claude-sonnet-4-6',
    })
    await tool.execute({ question: 'test' }, { messages: [], toolCallId: 't1' })

    expect(mockStream).toHaveBeenCalledWith('col1', 'test', {
      depth: 'deep',
      model: 'claude-sonnet-4-6',
    })
  })

  it('throws on error event', async () => {
    mockStream.mockReturnValue(
      makeStream({ type: 'error', message: 'Research failed' }),
    )

    const tool = deweyResearchTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
    })

    await expect(
      tool.execute({ question: 'test' }, { messages: [], toolCallId: 't1' }),
    ).rejects.toThrow('Research failed')
  })

  it('returns empty answer and sources when stream ends with no content', async () => {
    mockStream.mockReturnValue(
      makeStream({ type: 'done', sessionId: 'sess1', sources: [] }),
    )

    const tool = deweyResearchTool({
      apiKey: 'dwy_test_key',
      collectionId: 'col1',
    })
    const result = await tool.execute(
      { question: 'test' },
      { messages: [], toolCallId: 't1' },
    )

    expect(result).toEqual({ answer: '', sources: [] })
  })
})

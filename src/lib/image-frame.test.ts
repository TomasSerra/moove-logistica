import { describe, expect, it } from 'vitest'
import { DOCUMENTS, SECTIONS } from '@/config/documents'
import { FRAMES, fitFrame, frameToSource, rotatedSize } from './image-frame'

const phone = { width: 390, height: 600 }

describe('fitFrame', () => {
  it('centers the frame and keeps its proportion', () => {
    const frame = fitFrame(phone, FRAMES.card.ratio, 20)
    expect(frame.width).toBe(350)
    expect(frame.width / frame.height).toBeCloseTo(FRAMES.card.ratio)
    expect(frame.x).toBe(20)
    expect(frame.y * 2 + frame.height).toBeCloseTo(phone.height)
  })

  it('is limited by the height when the frame is tall', () => {
    const frame = fitFrame({ width: 800, height: 400 }, FRAMES.page.ratio, 20)
    expect(frame.height).toBeCloseTo(360)
  })
})

describe('frameToSource', () => {
  const frame = fitFrame(phone, FRAMES.card.ratio, 20)

  it.each([
    ['portrait', { width: 1080, height: 1920 }],
    ['landscape', { width: 1920, height: 1080 }],
  ])('maps the frame to a %s video', (_, source) => {
    const scale = Math.max(phone.width / source.width, phone.height / source.height)
    const area = frameToSource(frame, phone, source)
    expect(area.width).toBeCloseTo(frame.width / scale)
    expect(area.x + area.width / 2).toBeCloseTo(source.width / 2)
    expect(area.y + area.height / 2).toBeCloseTo(source.height / 2)
  })

  it('adds the margin when there is room', () => {
    const source = { width: 1080, height: 1920 }
    const area = frameToSource(frame, phone, source, 0.02)
    expect(area.width).toBeCloseTo(frameToSource(frame, phone, source).width * 1.04)
  })

  it('never leaves the video nor changes the proportion', () => {
    const source = { width: 390, height: 600 }
    const area = frameToSource(fitFrame(phone, FRAMES.card.ratio, 2), phone, source, 0.04)
    expect(area.x).toBeGreaterThanOrEqual(0)
    expect(area.x + area.width).toBeLessThanOrEqual(source.width + 1e-6)
    expect(area.width / area.height).toBeCloseTo(FRAMES.card.ratio)
  })
})

describe('rotatedSize', () => {
  it('swaps the sides on a quarter turn', () => {
    const size = rotatedSize({ width: 300, height: 200 }, 90)
    expect(size.width).toBeCloseTo(200)
    expect(size.height).toBeCloseTo(300)
  })
})

describe('document definitions', () => {
  it('gives every file a frame', () => {
    expect(DOCUMENTS.flatMap(({ files }) => files).every(({ frames }) => frames.length > 0)).toBe(true)
  })

  it('keeps the documents of each section together, in the order of the sections', () => {
    const order = DOCUMENTS.map(({ section }) => SECTIONS.findIndex(({ key }) => key === section))
    expect(order).not.toContain(-1)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })
})

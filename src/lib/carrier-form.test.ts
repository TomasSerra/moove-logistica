import { describe, expect, it } from 'vitest'
import { CARRIER_DOCUMENTS, OPTIONAL_FORM_DOCUMENTS, getRequestedFormDocuments } from './carrier-form'

describe('getRequestedFormDocuments', () => {
  it('keeps all documents for links without a permits parameter', () => {
    expect(getRequestedFormDocuments(null)).toEqual(CARRIER_DOCUMENTS)
  })

  it('keeps only required documents for an empty permits parameter', () => {
    expect(getRequestedFormDocuments('')).toEqual(
      CARRIER_DOCUMENTS.filter(({ section }) => section !== 'permits'),
    )
  })

  it('adds only the selected permit to the required documents', () => {
    const [selected] = OPTIONAL_FORM_DOCUMENTS
    expect(getRequestedFormDocuments(selected.key)).toEqual(
      CARRIER_DOCUMENTS.filter(({ section, key }) => section !== 'permits' || key === selected.key),
    )
  })
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { verifySummaries } from './audit-featured-studies.mjs'

test('checks each requested PMID without treating corrections as retractions', () => {
  const studies = [['example', '123']]
  const paper = { uid: '123', title: 'Study', pubtype: ['Journal Article'] }
  const verify = changes => verifySummaries(studies, { 123: { ...paper, ...changes } })
  verify({ commentscorrections: [{ refType: 'ErratumIn' }] })
  assert.throws(() => verifySummaries(studies, {}), /example PMID 123: missing/)
  assert.throws(() => verify({ pubtype: [] }), /incomplete/)
  assert.throws(() => verify({ uid: '456' }), /returned PMID 456/)
  assert.throws(() => verify({ pubtype: ['Retracted Publication'] }), /retraction flagged/)
  assert.throws(() => verify({ commentscorrections: [{ refType: 'RetractionIn' }] }), /retraction flagged/)
})

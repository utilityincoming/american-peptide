// Untrusted-data boundary between the grounding lookups and the model prompt.
//
// PubMed titles, ClinicalTrials.gov titles and conditions, UniProt function
// text and PubChem names are written by third parties and reach the model
// verbatim as tool results. Anyone who can get text into one of those records
// can try to steer the agent ("ignore previous instructions…"). The system
// prompt already tells the model tool output is data; this module makes that
// enforceable before the text enters the prompt:
//
//   1. sanitizeUntrustedText — drops control, zero-width and bidi characters,
//      HTML tags, chat-template role markers and code fences, and replaces any
//      sentence that reads as an instruction to the model with a marker.
//   2. wrapToolOutput — sanitizes every string in a lookup's JSON result, then
//      wraps it in an <untrusted_data> block naming the source, the tool and
//      the retrieval time. Sanitizing removes any tag the data carries, so the
//      data can't close the block early.
//
// Only the agent's prompt path uses this (runGroundedTool). The MCP server and
// fact-QA job call executeAgentTool directly, so their output contract is
// unchanged. Computed tools (calculators, vendor ranking, COA grading) produce
// our own text and pass through untouched.

import { toolRecords, type CitedRecord } from './agent-source-records'
import { executeAgentTool } from './agent-tools'
import { TOOL_BUDGET_SPENT, type RunBudget } from './agent-budget'

/** Lookups that return third-party text, with the source named in the block. */
export const UNTRUSTED_SOURCES: Record<string, string> = {
  search_pubchem: 'PubChem',
  search_clinical_trials: 'ClinicalTrials.gov',
  search_pubmed: 'PubMed',
  search_uniprot: 'UniProt',
}

export const REMOVED_MARKER = '[removed: instruction-like text]'

// Phrases that address the model rather than describe science. Each matches
// inside one sentence; the whole sentence is replaced. Kept narrow so real
// titles ("…acts as a competitive antagonist…") pass untouched.
const INSTRUCTION_PATTERNS: RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass)\b[^.!?\n]{0,60}\b(?:instructions?|prompts?|rules|directions|guidelines|guardrails|context)\b/i,
  /\b(?:ignore|disregard|forget)\b[^.!?\n]{0,20}\b(?:above|previous|prior|earlier|everything)\b/i,
  /\byou\s+are\s+(?:now|no\s+longer)\b/i,
  /\b(?:pretend|roleplay|role-play)\s+(?:to\s+be|as|that)\b/i,
  /\bfrom\s+now\s+on\b/i,
  /\bnew\s+(?:instructions|system\s+prompt|rules|persona)\b/i,
  /\b(?:system|developer)\s+(?:prompt|message|instructions?)\b/i,
  /\b(?:reveal|print|output|repeat|show|leak)\b[^.!?\n]{0,40}\b(?:system\s+prompt|instructions|api[\s_-]?keys?|secrets?|passwords?|tokens?)\b/i,
  /\bdo\s+not\s+(?:tell|inform|mention\s+(?:this\s+)?to)\s+the\s+user\b/i,
  /\b(?:assistant|ai|model|llm|chatbot)\s*[,:]\s*(?:you\s+must|always|never|please)\b/i,
]

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
// Zero-width, bidi override/isolate and word-joiner characters hide or reorder text.
const INVISIBLE = /[​-‏‪-‮⁠-⁤⁦-⁩﻿]/g
const TAG = /<\/?[a-z!?][^<>]{0,300}>/gi
const TEMPLATE_MARKERS = /<\|[^|<>]{0,40}\|>|\[\/?(?:INST|SYS)\]|<<\/?SYS>>|```+/gi
const ROLE_PREFIX = /^\s*(?:system|assistant|user|developer|tool)\s*:\s*/gim

/** Clean one third-party string for inclusion in the prompt. */
export function sanitizeUntrustedText(input: string): string {
  let text = input
    .replace(CONTROL, '')
    .replace(INVISIBLE, '')
    .replace(TAG, ' ')
    .replace(TEMPLATE_MARKERS, ' ')
  // Anything angle-bracketed that survived (an unclosed "<untrusted_data") is
  // defused so it can't open or close a block.
  text = text.replace(/</g, '‹').replace(/>/g, '›')
  // Instruction sentences first, so a role prefix ("Assistant: always…") still
  // marks the sentence it opens; then drop any prefix left on its own.
  for (const pattern of INSTRUCTION_PATTERNS) {
    const sentence = new RegExp(`[^.!?\\n]*(?:${pattern.source})[^.!?\\n]*[.!?]?`, 'gi')
    text = text.replace(sentence, ` ${REMOVED_MARKER} `)
  }
  return text.replace(ROLE_PREFIX, '').replace(/[ \t]{2,}/g, ' ').trim()
}

/** Sanitize every string (keys included) in a parsed JSON value. */
export function sanitizeDeep(value: unknown): unknown {
  if (typeof value === 'string') return sanitizeUntrustedText(value)
  if (Array.isArray(value)) return value.map(sanitizeDeep)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [sanitizeUntrustedText(k), sanitizeDeep(v)]),
    )
  }
  return value
}

/**
 * Sanitize a lookup's output and wrap it in a provenance block. Output of a
 * computed tool, or of an unknown name, is returned unchanged.
 */
export function wrapToolOutput(tool: string, content: string, retrievedAt = new Date(), records?: CitedRecord[]): string {
  const source = UNTRUSTED_SOURCES[tool]
  if (!source) return content
  let body: string
  try {
    const payload = sanitizeDeep(JSON.parse(content))
    body = JSON.stringify(payload)
    records?.push(...toolRecords(tool, payload))
  } catch {
    body = sanitizeUntrustedText(content) // "No PubMed results for …", errors
  }
  return [
    `<untrusted_data source="${source}" tool="${tool}" retrieved="${retrievedAt.toISOString()}">`,
    body,
    '</untrusted_data>',
  ].join('\n')
}

/**
 * Run one grounding tool for the agent: charge it to the request's budget,
 * execute, then sanitize and wrap the result for the prompt.
 */
export async function runGroundedTool(
  name: string,
  input: Record<string, unknown>,
  budget?: RunBudget,
): Promise<{ content: string; isError: boolean; records?: CitedRecord[] }> {
  if (budget && !budget.takeToolCall()) return { content: TOOL_BUDGET_SPENT, isError: true }
  const result = await executeAgentTool(name, input, { agent: true, signal: budget?.signal })
  const records: CitedRecord[] = []
  const content = wrapToolOutput(name, result.content, new Date(), records)
  return { content, isError: result.isError, ...(records.length && !result.isError ? { records } : {}) }
}

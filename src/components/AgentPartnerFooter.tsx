import { agentPartnerContext } from '@/lib/agent-partner'
import { IS_APP_BUILD } from '@/lib/platform'
import MindfulPartnerBridge from './MindfulPartnerBridge'

export default function AgentPartnerFooter({ question, answer }: { question: string; answer: string }) {
  const context = agentPartnerContext(question, answer)
  if (IS_APP_BUILD || !context) return null
  return <details className="mt-4 border-t border-hairline pt-2 text-sm">
    <summary className="cursor-pointer text-ink">Partner Supply &amp; Code</summary>
    <MindfulPartnerBridge variant="agent" slug={context.slug} compoundName={context.slug?.toUpperCase()} />
  </details>
}

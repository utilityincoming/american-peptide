import type { ComponentProps } from 'react'

// Loading a question runs the Agent. Submit only on user action so crawlers
// can discover /research without following blocked, auto-running query URLs.
export function AgentQuestion({ question, context, children, className, ...props }: {
  question: string
  context?: string
} & Pick<ComponentProps<'button'>, 'children' | 'className' | 'style' | 'onClick'>) {
  return (
    <form action="/research" method="get" className="contents">
      {context && <input type="hidden" name="ctx" value={context} />}
      <button type="submit" name="q" value={question} className={`cursor-pointer text-left ${className}`} {...props}>
        {children}
      </button>
    </form>
  )
}

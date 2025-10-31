import React from "react"
import Link from "next/link"

export type EditorJsBlock = {
  id: string
  type: string
  data: { text?: string; level?: number }
}

export default function EditorRenderer({ content }: { content: string | null | undefined }) {
  let blocks: EditorJsBlock[] = []
  if (content) {
    try {
      const parsed = JSON.parse(content)
      if (Array.isArray(parsed?.blocks)) {
        blocks = parsed.blocks as EditorJsBlock[]
      }
    } catch (_) {}
  }

  if (!blocks.length) {
    return (
      <div className="w-full rounded-md border border-[var(--color-secondary-800)]/20 bg-[var(--color-secondary-900)]/20 p-6">
        <h2 className="text-xl font-semibold mb-2">No content available</h2>
        <p className="text-sm text-[var(--color-secondary-400)]">
          Check back later or <Link href="/" className="underline hover:opacity-80">return to the homepage</Link>.
        </p>
      </div>
    )
  }

  const renderBlock = (block: EditorJsBlock) => {
    const { type, data } = block
    const html = data?.text || ""
    switch (type) {
      case "header": {
        const level = Math.min(Math.max(Number(data?.level) || 3, 1), 6)
        return React.createElement(
          `h${level}`,
          {
            key: block.id,
            className: "text-2xl font-semibold leading-8 tracking-[-0.06px] my-6",
            dangerouslySetInnerHTML: { __html: html },
          }
        )
      }
      case "paragraph":
      default:
        return (
          <p
            key={block.id}
            className="text-lg leading-7 tracking-[-0.045px] my-4"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
    }
  }

  return <>{blocks.map(renderBlock)}</>
}

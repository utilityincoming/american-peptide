import assert from 'node:assert/strict'

// Fails when a page scrolls sideways, naming the widest elements that escape
// the viewport (children of a horizontal scroller or of fixed bars are fine).
export async function assertNoOverflow(page, label) {
  const { width, scrollWidth, culprits } = await page.evaluate(() => {
    const width = window.innerWidth
    const clipped = (el) => {
      for (let node = el.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node)
        if (style.position === 'fixed' || /auto|scroll|hidden|clip/.test(style.overflowX)) return true
      }
      return false
    }
    const culprits = [...document.body.querySelectorAll('*')]
      .filter((el) => el.getBoundingClientRect().right > width + 1 && getComputedStyle(el).position !== 'fixed' && !clipped(el))
      .slice(0, 3)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0, 4).join('.')} (right ${Math.round(el.getBoundingClientRect().right)}px)`)
    return { width, scrollWidth: document.documentElement.scrollWidth, culprits }
  })
  assert(scrollWidth <= width, `${label} scrolls sideways at ${width}px: page is ${scrollWidth}px wide. ${culprits.join('; ')}`)
}

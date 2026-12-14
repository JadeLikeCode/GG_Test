import { useEffect, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

/**
 * "Our paths to growth" rows.
 * Each row repeats a small word + a BIG word. As the section scrolls through the
 * window, rows slide in opposite directions (scroll-linked, with an eased follow).
 * The rows loop seamlessly, so an edge never shows a gap.
 *
 * Place it full width inside the lime section, under the "Our paths to growth" label.
 *
 * @framerSupportedLayoutWidth stretch
 * @framerSupportedLayoutHeight auto
 */
export default function PathsRows(props) {
    const { rows, textColor, bigSize, smallSize, rowHeight, travel, style } = props
    const rootRef = useRef<HTMLDivElement>(null)
    const trackRefs = useRef<HTMLDivElement[]>([])
    const isStatic = useIsStaticRenderer()

    useEffect(() => {
        if (isStatic) return
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        let target = 0.5
        let current = 0.5
        let ticking = false
        let raf = 0

        const measure = () => {
            const r = rootRef.current?.getBoundingClientRect()
            if (!r) return
            target = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)))
        }
        const place = () => {
            const dist = innerWidth * travel
            const centered = current - 0.5 // 0.5 = the Figma layout
            const scale = Math.min(1, innerWidth / 1440)
            trackRefs.current.forEach((el, i) => {
                if (!el || !rows[i]) return
                const dir = rows[i].direction === "right" ? 1 : -1
                const offset = (rows[i].offset ?? -400) * scale
                const raw = offset + dir * centered * dist * 2
                const a = el.children[0] as HTMLElement
                const b = el.children[1] as HTMLElement
                const gap = parseFloat(getComputedStyle(el).columnGap) || 36
                const w = a.offsetWidth + b.offsetWidth + 2 * gap // one small+big pair
                const x = (((raw % w) + w) % w) - w
                el.style.transform = `translate3d(${x}px,0,0)`
            })
        }
        const frame = () => {
            current += (target - current) * 0.12
            place()
            if (Math.abs(target - current) > 0.0005) raf = requestAnimationFrame(frame)
            else ticking = false
        }
        const onScroll = () => {
            if (reduce) return
            measure()
            if (!ticking) {
                ticking = true
                raf = requestAnimationFrame(frame)
            }
        }
        measure()
        current = reduce ? 0.5 : target
        place()
        addEventListener("scroll", onScroll, { passive: true })
        addEventListener("resize", onScroll)
        // fonts can change word widths after load
        document.fonts?.ready.then(place)
        return () => {
            removeEventListener("scroll", onScroll)
            removeEventListener("resize", onScroll)
            cancelAnimationFrame(raf)
        }
    }, [isStatic, rows, travel])

    const small = { fontWeight: 300, fontSize: smallSize, letterSpacing: "-0.02em" }
    const big = { fontWeight: 500, fontSize: bigSize, letterSpacing: "-0.04em" }

    return (
        <div ref={rootRef} style={{ ...style, width: "100%", overflow: "hidden", color: textColor, fontFamily: '"Inter", sans-serif' }} aria-hidden="true">
            {rows.map((row, i) => (
                <div key={i} style={{ position: "relative", height: rowHeight }}>
                    <div
                        ref={(el) => (trackRefs.current[i] = el)}
                        style={{
                            position: "absolute",
                            top: rowHeight * 0.08,
                            left: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 36,
                            whiteSpace: "nowrap",
                            lineHeight: 1,
                            willChange: "transform",
                            transform: `translate3d(${row.offset ?? -400}px,0,0)`,
                        }}
                    >
                        {Array.from({ length: 8 }).flatMap((_, k) => [
                            <span key={`s${k}`} style={small}>{row.small}</span>,
                            <span key={`b${k}`} style={big}>{row.big}</span>,
                        ])}
                    </div>
                </div>
            ))}
        </div>
    )
}

PathsRows.defaultProps = {
    rows: [
        { small: "get aligned", big: "STRATEGY", direction: "left", offset: -420 },
        { small: "get seen", big: "BRAND + MESSAGING", direction: "right", offset: -900 },
        { small: "get moving", big: "MARKETING MATERIALS", direction: "left", offset: -260 },
    ],
    textColor: "#131316",
    bigSize: 168,
    smallSize: 56,
    rowHeight: 200,
    travel: 0.55,
}

addPropertyControls(PathsRows, {
    rows: {
        type: ControlType.Array,
        title: "Rows",
        control: {
            type: ControlType.Object,
            controls: {
                small: { type: ControlType.String, title: "Small" },
                big: { type: ControlType.String, title: "Big" },
                direction: { type: ControlType.Enum, title: "Moves", options: ["left", "right"], optionTitles: ["Left", "Right"] },
                offset: { type: ControlType.Number, title: "Start offset", min: -2000, max: 0, step: 10, unit: "px" },
            },
        },
    },
    textColor: { type: ControlType.Color, title: "Text" },
    bigSize: { type: ControlType.Number, title: "Big size", min: 40, max: 240, unit: "px" },
    smallSize: { type: ControlType.Number, title: "Small size", min: 16, max: 120, unit: "px" },
    rowHeight: { type: ControlType.Number, title: "Row height", min: 60, max: 300, unit: "px" },
    travel: { type: ControlType.Number, title: "Travel", min: 0.1, max: 1.5, step: 0.05 },
})

import { useEffect, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

/**
 * Good Growth hero animation.
 * A thick, jagged line chart draws itself upward, then straightens and thickens
 * into the exact slash from the GG logo mark. Click to replay.
 *
 * The frame is cropped tight to the slash (no empty padding around it), so the
 * component's edges are the slash's edges. Keep it square; resize freely.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 400
 * @framerIntrinsicHeight 400
 */
export default function GGSlashAnimation(props) {
    const { color, background, delay, drawDuration, morphDuration, replayOnClick, style } = props
    const lineRef = useRef<SVGPolylineElement>(null)
    const rafRef = useRef(0)
    const isStatic = useIsStaticRenderer()

    // Slash centreline in a 1000-unit box (from the logo mark), extended past the crop so the ends cut flat.
    // The slash fills x/y 217.4 to 782.56 of that box; the viewBox below crops to exactly that square.
    const A = [226.8, 845.3]
    const B = [773.2, 154.7]
    const BOX = { x: 217.4, y: 217.4, size: 565.16 }
    const SLASH_W = 92.5 // stroke width that gives the logo slash's thickness
    const CHART_W = 54
    // Jagged chart, kept inside the slash's square so nothing spills past the component edges
    const chart = [
        [245, 860],
        [324, 690],
        [388, 745],
        [466, 548],
        [533, 612],
        [609, 392],
        [669, 452],
        [755, 135],
    ]
    const slash = chart.map((_, i) => {
        const t = i / (chart.length - 1)
        return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]
    })
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const clamp = (t: number) => Math.max(0, Math.min(1, t))
    const points = (k: number) =>
        chart.map((p, i) => `${p[0] + (slash[i][0] - p[0]) * k},${p[1] + (slash[i][1] - p[1]) * k}`).join(" ")

    const T = {
        drawStart: delay,
        drawEnd: delay + drawDuration,
        morphStart: delay + drawDuration + 0.15,
        morphEnd: delay + drawDuration + 0.15 + morphDuration,
    }

    const render = (sec: number) => {
        const line = lineRef.current
        if (!line) return
        const draw = ease(clamp((sec - T.drawStart) / (T.drawEnd - T.drawStart)))
        const morph = ease(clamp((sec - T.morphStart) / (T.morphEnd - T.morphStart)))
        line.setAttribute("points", points(morph))
        line.setAttribute("stroke-width", String(CHART_W + (SLASH_W - CHART_W) * morph))
        if (draw < 1) {
            const L = line.getTotalLength ? line.getTotalLength() : 2000
            line.style.strokeDasharray = String(L)
            line.style.strokeDashoffset = String(L * (1 - draw))
        } else {
            line.style.strokeDasharray = "none"
            line.style.strokeDashoffset = "0"
        }
        line.style.opacity = draw > 0 ? "1" : "0"
    }

    const play = () => {
        cancelAnimationFrame(rafRef.current)
        const t0 = performance.now()
        const tick = (now: number) => {
            const sec = (now - t0) / 1000
            render(sec)
            if (sec < T.morphEnd + 0.05) rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
    }

    useEffect(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        if (isStatic || reduce) render(99)
        else play()
        return () => cancelAnimationFrame(rafRef.current)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isStatic, delay, drawDuration, morphDuration])

    // On the canvas / static export, show the finished slash
    const finalPoints = points(1)

    return (
        <div
            style={{ ...style, width: "100%", height: "100%", background, cursor: replayOnClick ? "pointer" : "default" }}
            onClick={replayOnClick ? play : undefined}
            role="img"
            aria-label="Good Growth logo: a rising line chart becomes the slash"
        >
            <svg
                viewBox={`${BOX.x} ${BOX.y} ${BOX.size} ${BOX.size}`}
                width="100%"
                height="100%"
                preserveAspectRatio="xMidYMid meet"
                style={{ display: "block" }}
                aria-hidden="true"
            >
                <defs>
                    <clipPath id="ggSlashCrop">
                        <rect x={BOX.x} y={BOX.y} width={BOX.size} height={BOX.size} />
                    </clipPath>
                </defs>
                <g clipPath="url(#ggSlashCrop)">
                    <polyline
                        ref={lineRef}
                        points={finalPoints}
                        fill="none"
                        stroke={color}
                        strokeWidth={SLASH_W}
                        strokeLinejoin="miter"
                        strokeMiterlimit={10}
                        strokeLinecap="butt"
                    />
                </g>
            </svg>
        </div>
    )
}

GGSlashAnimation.defaultProps = {
    color: "#F1FF72",
    background: "transparent",
    delay: 0.3,
    drawDuration: 1.0,
    morphDuration: 0.75,
    replayOnClick: true,
}

addPropertyControls(GGSlashAnimation, {
    color: { type: ControlType.Color, title: "Line" },
    background: { type: ControlType.Color, title: "Background" },
    delay: { type: ControlType.Number, title: "Delay", min: 0, max: 3, step: 0.05, unit: "s" },
    drawDuration: { type: ControlType.Number, title: "Draw", min: 0.2, max: 4, step: 0.05, unit: "s" },
    morphDuration: { type: ControlType.Number, title: "Morph", min: 0.2, max: 4, step: 0.05, unit: "s" },
    replayOnClick: { type: ControlType.Boolean, title: "Click replays" },
})

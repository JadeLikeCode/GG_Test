import { useEffect, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

/**
 * Sandia Mountains strip that sits directly above the footer.
 * Shows the top part of the photo (the valley is cropped off) and, as the page
 * scrolls to the bottom, the mountains ease up from lower down into place.
 *
 * Give it full width; its height follows the image (crop ratio).
 *
 * @framerSupportedLayoutWidth stretch
 * @framerSupportedLayoutHeight auto
 */
export default function SandiasRise(props) {
    const { image, visibleHeight, imageWidth, imageHeight, riseAmount, zoomOnPhone, style } = props
    const boxRef = useRef<HTMLDivElement>(null)
    const imgRef = useRef<HTMLImageElement>(null)
    const isStatic = useIsStaticRenderer()

    useEffect(() => {
        if (isStatic) return
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        if (reduce) return
        let target = 1
        let cur = 1
        let ticking = false
        let raf = 0
        const measure = () => {
            const r = boxRef.current?.getBoundingClientRect()
            if (!r) return
            const below = document.documentElement.scrollHeight - (scrollY + r.bottom) // footer etc. under the strip
            const start = innerHeight
            const end = innerHeight - r.height - Math.max(0, below)
            target = Math.min(1, Math.max(0, (start - r.top) / Math.max(1, start - end)))
        }
        const frame = () => {
            cur += (target - cur) * 0.1
            if (imgRef.current) imgRef.current.style.transform = `translate3d(0, ${((1 - cur) * riseAmount).toFixed(2)}%, 0)`
            if (Math.abs(target - cur) > 0.001) raf = requestAnimationFrame(frame)
            else ticking = false
        }
        const onScroll = () => {
            measure()
            if (!ticking) {
                ticking = true
                raf = requestAnimationFrame(frame)
            }
        }
        measure()
        cur = target
        frame()
        addEventListener("scroll", onScroll, { passive: true })
        addEventListener("resize", onScroll)
        return () => {
            removeEventListener("scroll", onScroll)
            removeEventListener("resize", onScroll)
            cancelAnimationFrame(raf)
        }
    }, [isStatic, riseAmount])

    const phone = typeof window !== "undefined" && window.innerWidth < 860
    const zoom = phone ? zoomOnPhone : 1
    const ratio = (imageWidth / (imageHeight * visibleHeight)) / zoom // width / visible height

    return (
        <div ref={boxRef} style={{ ...style, width: "100%", aspectRatio: String(ratio), overflow: "hidden", lineHeight: 0, pointerEvents: "none" }} aria-hidden="true">
            {image?.src && (
                <img
                    ref={imgRef}
                    src={image.src}
                    srcSet={image.srcSet}
                    alt=""
                    loading="lazy"
                    style={{ display: "block", width: `${zoom * 100}%`, marginLeft: `${-(zoom - 1) * 50}%`, height: "auto", willChange: "transform" }}
                />
            )}
        </div>
    )
}

SandiasRise.defaultProps = {
    visibleHeight: 0.5, // show the top half of the photo
    imageWidth: 2851,
    imageHeight: 730,
    riseAmount: 18, // % of the image height it starts below its final spot
    zoomOnPhone: 1.8,
}

addPropertyControls(SandiasRise, {
    image: { type: ControlType.ResponsiveImage, title: "Image" },
    visibleHeight: { type: ControlType.Number, title: "Show top", min: 0.2, max: 1, step: 0.05, displayStepper: true },
    imageWidth: { type: ControlType.Number, title: "Image W", min: 1, max: 10000, unit: "px" },
    imageHeight: { type: ControlType.Number, title: "Image H", min: 1, max: 10000, unit: "px" },
    riseAmount: { type: ControlType.Number, title: "Rise", min: 0, max: 50, unit: "%" },
    zoomOnPhone: { type: ControlType.Number, title: "Phone zoom", min: 1, max: 3, step: 0.1 },
})

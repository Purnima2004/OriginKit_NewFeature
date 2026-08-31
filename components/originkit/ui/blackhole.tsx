"use client"
import * as React from "react"
import { useRef, useEffect, useCallback, useState } from "react"

/**
 * BlackHole - A premium 3D glowing white black hole accretion disk component.
 *
 * Renders a single central gravitationally bound accretion disk
 * with pure white glowing particles, particle light trails, and a luminous event horizon rim.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 600
 * @framerIntrinsicHeight 600
 */

// ─── Types ───────────────────────────────────────────────────

type Particle = {
    angle: number
    radius: number
    height: number
    speedOffset: number
    glowSize: number
    colorIdx: number
}

type Centre = {
    voidRadius?: number
    voidX?: number
    voidY?: number
}

type Props = {
    showCenter?: boolean
    centre?: Centre
    particleCount?: number
    particleSize?: number
    colors?: string[]
    outerRadius?: number
    tilt?: number
    tiltSideway?: number
    trail?: number
    orbitSpeed?: number
    pullSpeed?: number
    style?: React.CSSProperties
}

// ─── Constants ───────────────────────────────────────────────

const BG = "#000000"
const PERSPECTIVE = 1300
const WHITE = "#ffffff"

// ─── Defaults ────────────────────────────────────────────────

const DEFAULT_CENTRE = {
    voidRadius: 35,
    voidX: 50,
    voidY: 50,
}

const DEFAULTS = {
    showCenter: true,
    centre: DEFAULT_CENTRE,
    particleCount: 1400,
    particleSize: 4,
    colors: [WHITE],
    outerRadius: 55,
    tilt: 22,
    tiltSideway: 160,
    trail: 45,
    orbitSpeed: 4,
    pullSpeed: 0,
}

// ─── Component ───────────────────────────────────────────────

export default function BlackHole(props: Props) {
    props = { ...DEFAULTS, ...props }
    const {
        showCenter = DEFAULTS.showCenter,
        centre,
        particleCount = DEFAULTS.particleCount,
        particleSize: particleSizeRaw = DEFAULTS.particleSize,
        colors = DEFAULTS.colors,
        outerRadius = DEFAULTS.outerRadius,
        tilt = DEFAULTS.tilt,
        tiltSideway = DEFAULTS.tiltSideway,
        trail: trailRaw = DEFAULTS.trail,
        orbitSpeed = DEFAULTS.orbitSpeed,
        pullSpeed: pullSpeedRaw = DEFAULTS.pullSpeed,
        style,
    } = props

    const {
        voidRadius: rawVoidRadius,
        voidX,
        voidY,
    } = {
        ...DEFAULT_CENTRE,
        ...centre,
    }

    const perspective = PERSPECTIVE

    const particleSize =
        0.5 + (Math.max(1, Math.min(50, particleSizeRaw ?? 20)) - 1) * (4 / 49)
    const pullSpeed = Math.max(0, pullSpeedRaw ?? 1) / 2
    const trailAlpha = Math.max(
        0.02,
        1 - (Math.max(0, trailRaw ?? 40) / 50) * 0.98
    )

    const voidRadius = showCenter !== false ? rawVoidRadius : 1

    const outerRadFromSize = useCallback(
        (w: number, _h: number) => {
            const maxR = w / 2.8
            const pct = Math.max(0, Math.min(100, outerRadius)) / 100
            return voidRadius + pct * (maxR - voidRadius)
        },
        [voidRadius, outerRadius]
    )

    const canvasRef = useRef<HTMLCanvasElement>(null)
    const fgCanvasRef = useRef<HTMLCanvasElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const particlesRef = useRef<Particle[]>([])
    const animRef = useRef<number>(0)
    const sizeRef = useRef({ w: 600, h: 600 })
    const [sizeVersion, setSizeVersion] = useState(0)

    // ─── Initialize Particles ────────────────────────────────

    const initParticles = useCallback(
        (count: number, horizonRad: number, outerRad: number, colorsLength: number) => {
            const pts: Particle[] = []
            for (let i = 0; i < count; i++) {
                const radius =
                    horizonRad +
                    Math.pow(Math.random(), 2) * (outerRad - horizonRad)
                pts.push({
                    angle: Math.random() * Math.PI * 2,
                    radius,
                    height: (Math.random() - 0.5) * 16,
                    speedOffset: 0.75 + Math.random() * 0.5,
                    glowSize: 0.8 + Math.random() * 1.5,
                    colorIdx: Math.floor(Math.random() * Math.max(1, colorsLength)),
                })
            }
            particlesRef.current = pts
        },
        []
    )

    useEffect(() => {
        const { w, h } = sizeRef.current
        initParticles(particleCount, voidRadius, outerRadFromSize(w, h), colors.length)
    }, [particleCount, voidRadius, colors.length, initParticles, outerRadFromSize, sizeVersion])

    // ─── Resize Observer ─────────────────────────────────────

    useEffect(() => {
        const container = containerRef.current
        const canvas = canvasRef.current
        const fgCanvas = fgCanvasRef.current
        if (!container || !canvas || !fgCanvas) return

        const ro = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect
                const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
                canvas.width = width * dpr
                canvas.height = height * dpr
                canvas.style.width = `${width}px`
                canvas.style.height = `${height}px`
                fgCanvas.width = width * dpr
                fgCanvas.height = height * dpr
                fgCanvas.style.width = `${width}px`
                fgCanvas.style.height = `${height}px`
                const prev = sizeRef.current
                sizeRef.current = { w: width, h: height }
                if (prev.w !== width || prev.h !== height) {
                    setSizeVersion((v) => v + 1)
                }
            }
        })
        ro.observe(container)
        return () => ro.disconnect()
    }, [])

    // ─── Animation Loop ──────────────────────────────────────

    useEffect(() => {
        const canvas = canvasRef.current
        const fgCanvas = fgCanvasRef.current
        if (!canvas || !fgCanvas) return
        const ctx = canvas.getContext("2d")
        const fgCtx = fgCanvas.getContext("2d")
        if (!ctx || !fgCtx) return

        let lastTime = performance.now()

        const draw = (now: number) => {
            const dt = Math.min((now - lastTime) / 16.667, 3)
            lastTime = now

            const { w, h } = sizeRef.current
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

            ctx.globalAlpha = 1.0
            fgCtx.globalAlpha = 1.0

            // Fade clear for glowing trails
            ctx.globalCompositeOperation = "destination-out"
            ctx.fillStyle = `rgba(0, 0, 0, ${trailAlpha})`
            ctx.fillRect(0, 0, w, h)
            ctx.globalCompositeOperation = "source-over"

            fgCtx.globalCompositeOperation = "destination-out"
            fgCtx.fillStyle = `rgba(0, 0, 0, ${trailAlpha})`
            fgCtx.fillRect(0, 0, w, h)
            fgCtx.globalCompositeOperation = "source-over"

            const outerRad = outerRadFromSize(w, h)

            const center = {
                x: (voidX / 100) * w,
                y: (voidY / 100) * h,
            }

            const pts = particlesRef.current
            const tiltRad = (tilt * Math.PI) / 180
            const tiltSidewayRad = (tiltSideway * Math.PI) / 180

            type ProjectedPt = {
                x: number
                y: number
                size: number
                alpha: number
                z: number
                glowSize: number
                color: string
            }

            const backgroundParticles: ProjectedPt[] = []
            const foregroundParticles: ProjectedPt[] = []

            for (let i = 0; i < pts.length; i++) {
                const pt = pts[i]

                const speedFactor = Math.sqrt(
                    voidRadius / Math.max(pt.radius, 10)
                )
                const localOrbitSpeed =
                    orbitSpeed * speedFactor * pt.speedOffset
                const localPullSpeed = pullSpeed * speedFactor * pt.speedOffset

                pt.angle += localOrbitSpeed * 0.012 * dt
                pt.radius -= localPullSpeed * dt

                if (pt.radius < voidRadius) {
                    pt.radius =
                        voidRadius +
                        0.7 * (outerRad - voidRadius) +
                        Math.random() * 0.3 * (outerRad - voidRadius)
                    pt.angle = Math.random() * Math.PI * 2
                    pt.height = (Math.random() - 0.5) * 16
                    continue
                }

                const cosA = Math.cos(pt.angle)
                const sinA = Math.sin(pt.angle)

                const x_base = pt.radius * cosA
                const y_base = pt.height
                const z_base = pt.radius * sinA

                const x1 = x_base
                const y1 =
                    y_base * Math.cos(tiltRad) + z_base * Math.sin(tiltRad)
                const z1 =
                    -y_base * Math.sin(tiltRad) + z_base * Math.cos(tiltRad)

                const x3d =
                    x1 * Math.cos(tiltSidewayRad) - y1 * Math.sin(tiltSidewayRad)
                const y3d =
                    x1 * Math.sin(tiltSidewayRad) + y1 * Math.cos(tiltSidewayRad)
                const z3d = z1

                const scale = perspective / (perspective + z3d)
                const px = center.x + x3d * scale
                const py = center.y + y3d * scale

                if (px < -30 || px > w + 30 || py < -30 || py > h + 30) continue

                const size = Math.max(0.4, particleSize * scale)
                const alpha = Math.max(
                    0.4,
                    1 - ((z3d + outerRad) / (2 * outerRad)) * 0.4
                )

                const projectedPt: ProjectedPt = {
                    x: px,
                    y: py,
                    size,
                    alpha,
                    z: z3d,
                    glowSize: pt.glowSize * scale,
                    color: colors[pt.colorIdx % colors.length] ?? WHITE,
                }

                if (z3d >= 0) {
                    backgroundParticles.push(projectedPt)
                } else {
                    foregroundParticles.push(projectedPt)
                }
            }

            backgroundParticles.sort((a, b) => b.z - a.z)
            foregroundParticles.sort((a, b) => b.z - a.z)

            // ─── Step A: Draw Glowing White Background Particles ───
            ctx.globalCompositeOperation = "lighter"
            for (let i = 0; i < backgroundParticles.length; i++) {
                const pt = backgroundParticles[i]
                
                // Outer Glow Halo (slightly softened glow)
                ctx.globalAlpha = pt.alpha * 0.2
                ctx.fillStyle = pt.color
                ctx.beginPath()
                ctx.arc(pt.x, pt.y, pt.size * (1.3 + pt.glowSize * 0.6), 0, Math.PI * 2)
                ctx.fill()

                // Intense Core
                ctx.globalAlpha = pt.alpha
                ctx.beginPath()
                ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2)
                ctx.fill()
            }

            // ─── Step B: Draw Glowing Center Event Horizon ───
            if (showCenter !== false) {
                // Slightly reduced white photon sphere glow behind black core
                ctx.globalCompositeOperation = "lighter"
                const outerGlowGrad = ctx.createRadialGradient(
                    center.x,
                    center.y,
                    voidRadius * 0.6,
                    center.x,
                    center.y,
                    voidRadius * 2.1
                )
                outerGlowGrad.addColorStop(0, "rgba(255, 255, 255, 0.65)")
                outerGlowGrad.addColorStop(0.35, "rgba(255, 255, 255, 0.28)")
                outerGlowGrad.addColorStop(0.7, "rgba(255, 255, 255, 0.08)")
                outerGlowGrad.addColorStop(1, "rgba(255, 255, 255, 0)")

                ctx.globalAlpha = 1.0
                ctx.fillStyle = outerGlowGrad
                ctx.beginPath()
                ctx.arc(center.x, center.y, voidRadius * 2.1, 0, Math.PI * 2)
                ctx.fill()

                // Absolute Black Central Core
                ctx.globalCompositeOperation = "source-over"
                ctx.fillStyle = BG
                ctx.beginPath()
                ctx.arc(center.x, center.y, voidRadius, 0, Math.PI * 2)
                ctx.fill()

                // Crisp White Horizon Rim
                ctx.globalCompositeOperation = "lighter"
                const rimGrad = ctx.createRadialGradient(
                    center.x,
                    center.y,
                    voidRadius * 0.88,
                    center.x,
                    center.y,
                    voidRadius * 1.18
                )
                rimGrad.addColorStop(0, "rgba(255, 255, 255, 0)")
                rimGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.75)")
                rimGrad.addColorStop(0.85, "rgba(255, 255, 255, 0.25)")
                rimGrad.addColorStop(1, "rgba(255, 255, 255, 0)")

                ctx.globalAlpha = 1.0
                ctx.fillStyle = rimGrad
                ctx.beginPath()
                ctx.arc(center.x, center.y, voidRadius * 1.18, 0, Math.PI * 2)
                ctx.fill()
            }

            // ─── Step C: Draw Glowing White Foreground Particles ───
            fgCtx.globalCompositeOperation = "lighter"
            for (let i = 0; i < foregroundParticles.length; i++) {
                const pt = foregroundParticles[i]
                
                // Outer Glow Halo (slightly softened glow)
                fgCtx.globalAlpha = pt.alpha * 0.22
                fgCtx.fillStyle = pt.color
                fgCtx.beginPath()
                fgCtx.arc(pt.x, pt.y, pt.size * (1.4 + pt.glowSize * 0.6), 0, Math.PI * 2)
                fgCtx.fill()

                // Core Particle
                fgCtx.globalAlpha = pt.alpha
                fgCtx.beginPath()
                fgCtx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2)
                fgCtx.fill()
            }

            animRef.current = requestAnimationFrame(draw)
        }

        animRef.current = requestAnimationFrame(draw)
        return () => cancelAnimationFrame(animRef.current)
    }, [
        voidX,
        voidY,
        voidRadius,
        showCenter,
        particleCount,
        particleSize,
        JSON.stringify(colors),
        outerRadFromSize,
        tilt,
        tiltSideway,
        trailAlpha,
        orbitSpeed,
        pullSpeed,
        perspective,
    ])

    return (
        <div
            ref={containerRef}
            style={{
                width: "100%",
                height: "100%",
                background: "#000000",
                ...style,
                position: "relative",
                overflow: "hidden",
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    filter: "drop-shadow(0 0 6px rgba(255, 255, 255, 0.35))",
                }}
            />
            <canvas
                ref={fgCanvasRef}
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    filter: "drop-shadow(0 0 8px rgba(255, 255, 255, 0.45))",
                }}
            />
        </div>
    )
}
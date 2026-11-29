import React, { useEffect, useRef } from 'react'

const TELEMETRY_LABELS = [
  'ALX', '31.20°N', '29.91°E', 'FLUID', '.NET10', 'REACT19',
  'SYNC', 'CQRS', '0.04MS', 'ACID', 'SYS_OK', 'TLS1.3',
]

export function AmbientCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    if (prefersReducedMotion) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const SPACING = 36
    const HOVER_RADIUS = 150
    const HOVER_RADIUS_SQ = HOVER_RADIUS * HOVER_RADIUS
    const IDLE_FRAME_MS = 50 // ~20fps for subtle pulsing labels when pointer is idle

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)

    const setupCanvas = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = '9px "JetBrains Mono", monospace'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 0.8
    }

    setupCanvas()

    let resizeTimer = null
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(setupCanvas, 120)
    }
    window.addEventListener('resize', onResize, { passive: true })

    // Subtle pulsing micro-telemetry nodes
    const telemetryNodes = Array.from({ length: 8 }, () => ({
      x: Math.floor((Math.random() * width) / SPACING) * SPACING,
      y: Math.floor((Math.random() * height) / SPACING) * SPACING,
      label: TELEMETRY_LABELS[Math.floor(Math.random() * TELEMETRY_LABELS.length)],
      phase: Math.random() * Math.PI * 2,
      speed: 0.045 + Math.random() * 0.03,
    }))

    const mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false }

    const onMouseMove = (e) => {
      mouse.targetX = e.clientX
      mouse.targetY = e.clientY
      mouse.active = true
    }

    const onMouseLeave = () => {
      mouse.targetX = -1000
      mouse.targetY = -1000
      mouse.active = false
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })
    document.addEventListener('mouseleave', onMouseLeave, { passive: true })

    let frameId = null
    let isTabVisible = !document.hidden
    let lastDrawTime = 0

    const render = (now) => {
      if (!isTabVisible) {
        frameId = null
        return
      }

      const dxMouse = mouse.targetX - mouse.x
      const dyMouse = mouse.targetY - mouse.y
      const isLerping = Math.abs(dxMouse) > 0.5 || Math.abs(dyMouse) > 0.5

      // Throttle to ~20 FPS when pointer is idle; run full refresh rate while pointer moves
      if (!isLerping && now - lastDrawTime < IDLE_FRAME_MS) {
        frameId = requestAnimationFrame(render)
        return
      }

      const dtScale = lastDrawTime ? Math.min((now - lastDrawTime) / 16.67, 4) : 1
      lastDrawTime = now

      ctx.clearRect(0, 0, width, height)

      if (isLerping) {
        const lerp = 1 - Math.pow(0.85, dtScale)
        mouse.x += dxMouse * lerp
        mouse.y += dyMouse * lerp
      } else {
        mouse.x = mouse.targetX
        mouse.y = mouse.targetY
      }

      // 1. Bounded Hover Spotlight Dots (only iterates ~8x8 local cells instead of full viewport)
      if (mouse.x > -HOVER_RADIUS && mouse.y > -HOVER_RADIUS) {
        const maxCol = Math.ceil(width / SPACING)
        const maxRow = Math.ceil(height / SPACING)
        const startCol = Math.max(0, Math.floor((mouse.x - HOVER_RADIUS) / SPACING))
        const endCol = Math.min(maxCol, Math.ceil((mouse.x + HOVER_RADIUS) / SPACING))
        const startRow = Math.max(0, Math.floor((mouse.y - HOVER_RADIUS) / SPACING))
        const endRow = Math.min(maxRow, Math.ceil((mouse.y + HOVER_RADIUS) / SPACING))

        for (let c = startCol; c <= endCol; c++) {
          const px = c * SPACING + SPACING / 2
          const dx = px - mouse.x
          const dxSq = dx * dx
          for (let r = startRow; r <= endRow; r++) {
            const py = r * SPACING + SPACING / 2
            const dy = py - mouse.y
            const distSq = dxSq + dy * dy

            if (distSq < HOVER_RADIUS_SQ) {
              const factor = 1 - Math.sqrt(distSq) / HOVER_RADIUS
              const alpha = 0.08 + factor * 0.34
              const radius = 1.0 + factor * 1.4
              ctx.beginPath()
              ctx.arc(px, py, radius, 0, Math.PI * 2)
              ctx.fillStyle = `rgba(0, 240, 255, ${alpha.toFixed(3)})`
              ctx.fill()
            }
          }
        }
      }

      // 2. Subtle Technical Micro-Telemetry Nodes (8 nodes total)
      for (let i = 0; i < telemetryNodes.length; i++) {
        const node = telemetryNodes[i]
        node.phase += node.speed * dtScale * 0.4
        const alpha = 0.08 + Math.sin(node.phase) * 0.08

        if (alpha > 0.02) {
          const a = alpha.toFixed(3)
          ctx.fillStyle = `rgba(0, 240, 255, ${a})`
          ctx.fillText(node.label, node.x + 6, node.y + 6)

          ctx.strokeStyle = `rgba(0, 240, 255, ${(alpha * 0.7).toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(node.x - 3, node.y)
          ctx.lineTo(node.x + 3, node.y)
          ctx.moveTo(node.x, node.y - 3)
          ctx.lineTo(node.x, node.y + 3)
          ctx.stroke()
        }
      }

      frameId = requestAnimationFrame(render)
    }

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden
      if (isTabVisible && !frameId) {
        lastDrawTime = 0
        frameId = requestAnimationFrame(render)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    frameId = requestAnimationFrame(render)

    return () => {
      if (frameId) cancelAnimationFrame(frameId)
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseleave', onMouseLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  )
}

import React, { useRef, useEffect, useState } from 'react'
import { Button } from '@identity-flow/design-system'
import { Eraser, Undo, CheckCircle } from 'lucide-react'

interface SignaturePadProps {
    onChange: (base64: string | null) => void
    height?: number
    className?: string
}

export function SignaturePad({ onChange, height = 200, className }: SignaturePadProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [isDrawing, setIsDrawing] = useState(false)
    const [hasStarted, setHasStarted] = useState(false)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d')
        if (!ctx) return

        // Set high quality
        const dpr = window.devicePixelRatio || 1
        const rect = canvas.getBoundingClientRect()
        canvas.width = rect.width * dpr
        canvas.height = rect.height * dpr
        ctx.scale(dpr, dpr)

        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#0f172a' // Slate 900
        ctx.lineWidth = 2
    }, [])

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true)
        setHasStarted(true)
        draw(e)
    }

    const stopDrawing = () => {
        setIsDrawing(false)
        const ctx = canvasRef.current?.getContext('2d')
        ctx?.beginPath() // Reset path

        // Export to base64
        if (canvasRef.current) {
            onChange(canvasRef.current.toDataURL('image/png'))
        }
    }

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) return

        const rect = canvas.getBoundingClientRect()
        let x, y

        if (e.nativeEvent instanceof MouseEvent) {
            x = e.nativeEvent.clientX - rect.left
            y = e.nativeEvent.clientY - rect.top
        } else {
            x = e.nativeEvent.touches[0].clientX - rect.left
            y = e.nativeEvent.touches[0].clientY - rect.top
        }

        ctx.lineTo(x, y)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(x, y)
    }

    const clear = () => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) return
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        setHasStarted(false)
        onChange(null)
    }

    return (
        <div className={`space-y-2 ${className}`}>
            <div className="relative group border-2 border-slate-200 rounded-xl bg-slate-50 overflow-hidden cursor-crosshair">
                <canvas
                    ref={canvasRef}
                    height={height}
                    className="w-full touch-none"
                    onMouseDown={startDrawing}
                    onMouseUp={stopDrawing}
                    onMouseMove={draw}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchEnd={stopDrawing}
                    onTouchMove={draw}
                />

                {!hasStarted && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40 select-none">
                        <span className="text-sm font-medium text-slate-400">Sign here...</span>
                    </div>
                )}

                <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 bg-white/80 hover:bg-white border text-slate-500 hover:text-red-500 rounded-lg"
                        onClick={clear}
                    >
                        <Eraser className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div className="flex items-center justify-between px-1">
                <p className="text-[10px] text-slate-400 font-medium">Digital Signature (Capture as PNG)</p>
                {hasStarted && (
                    <span className="flex items-center gap-1 text-[10px] text-green-600 font-bold animate-fade-in">
                        <CheckCircle className="h-3 w-3" /> Captured
                    </span>
                )}
            </div>
        </div>
    )
}

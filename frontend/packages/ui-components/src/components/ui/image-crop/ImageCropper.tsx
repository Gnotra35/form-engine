import { useState, useCallback } from 'react'
import Cropper, { Area } from 'react-easy-crop'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Slider, Label
} from "@identity-flow/design-system"
import getCroppedImg from './cropImage'
import { ZoomIn, RotateCw, Check } from "lucide-react"

interface ImageCropperProps {
    open: boolean
    imageSrc: string | null
    onClose: () => void
    onCropComplete: (croppedImage: string) => void
    aspectRatio?: number
}

export function ImageCropper({ open, imageSrc, onClose, onCropComplete, aspectRatio = 1 }: ImageCropperProps) {
    const [crop, setCrop] = useState({ x: 0, y: 0 })
    const [rotation, setRotation] = useState(0)
    const [zoom, setZoom] = useState(1)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
    const [isProccessing, setIsProcessing] = useState(false)

    const onCropChange = (crop: { x: number; y: number }) => {
        setCrop(crop)
    }

    const onZoomChange = (zoom: number) => {
        setZoom(zoom)
    }

    const onRotationChange = (rotation: number) => {
        setRotation(rotation)
    }

    const onCropCompleteHandler = useCallback((_: Area, croppedAreaPixels: Area) => {
        setCroppedAreaPixels(croppedAreaPixels)
    }, [])

    const handleSave = async () => {
        if (!imageSrc || !croppedAreaPixels) return

        setIsProcessing(true)
        try {
            const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels, rotation)
            onCropComplete(croppedImage)
            onClose()
        } catch (e) {
            console.error('Failed to crop image', e)
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <Dialog open={open && !!imageSrc} onOpenChange={onClose}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>Edit Image</DialogTitle>
                </DialogHeader>

                <div className="relative h-[400px] w-full bg-slate-900 rounded-lg overflow-hidden my-4">
                    {imageSrc && (
                        <Cropper
                            image={imageSrc}
                            crop={crop}
                            rotation={rotation}
                            zoom={zoom}
                            aspect={aspectRatio}
                            onCropChange={onCropChange}
                            onRotationChange={onRotationChange}
                            onCropComplete={onCropCompleteHandler}
                            onZoomChange={onZoomChange}
                        />
                    )}
                </div>

                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <Label className="w-16">Zoom</Label>
                        <ZoomIn className="h-4 w-4 text-muted-foreground" />
                        <Slider
                            value={[zoom]}
                            min={1}
                            max={3}
                            step={0.1}
                            onValueChange={(val) => setZoom(val[0])}
                            className="flex-1"
                        />
                    </div>

                    <div className="flex items-center gap-4">
                        <Label className="w-16">Rotate</Label>
                        <RotateCw className="h-4 w-4 text-muted-foreground" />
                        <Slider
                            value={[rotation]}
                            min={0}
                            max={360}
                            step={1}
                            onValueChange={(val) => setRotation(val[0])}
                            className="flex-1"
                        />
                    </div>
                </div>

                <DialogFooter className="mt-4">
                    <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                    <Button type="button" onClick={handleSave} disabled={isProccessing} className="gap-2">
                        {isProccessing ? 'Proccessing...' : (
                            <>
                                <Check className="h-4 w-4" /> Save Crop
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

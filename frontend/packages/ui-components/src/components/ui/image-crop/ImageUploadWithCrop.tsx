import { useState, useRef } from 'react'
import { Button, Label } from "@identity-flow/design-system"
import { Upload, X, Crop } from "lucide-react"
import { ImageCropper } from './ImageCropper'

interface ImageUploadWithCropProps {
    label: string
    value?: string
    onChange: (base64: string | null) => void
    aspectRatio?: number
    className?: string
    accept?: string
}

export function ImageUploadWithCrop({ label, value, onChange, aspectRatio = 1, className, accept = "image/*" }: ImageUploadWithCropProps) {
    const [tempImage, setTempImage] = useState<string | null>(null)
    const [isCropperOpen, setIsCropperOpen] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            // Validate file size (5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert("File is too large. Max 5MB allowed.")
                return
            }

            const reader = new FileReader()
            reader.onload = () => {
                setTempImage(reader.result as string)
                setIsCropperOpen(true)
            }
            reader.onerror = () => {
                alert("Failed to read file. Please try another image.")
            }
            reader.readAsDataURL(file)
        }
    }

    const handleClear = () => {
        onChange(null)
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    return (
        <div className={`space-y-3 ${className}`}>
            <Label className="text-sm font-semibold text-slate-700">{label}</Label>

            <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 transition-all hover:bg-slate-50 hover:border-primary/30">
                {value ? (
                    <div className="relative group w-full aspect-video flex items-center justify-center">
                        <img
                            src={value}
                            alt="Uploaded"
                            className="max-h-full rounded-lg shadow-md border bg-white object-contain"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setIsCropperOpen(true)}
                                className="h-8 gap-1.5"
                            >
                                <Crop className="h-4 w-4" /> Recrop
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={handleClear}
                                className="h-8 gap-1.5"
                            >
                                <X className="h-4 w-4" /> Remove
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div
                        className="flex flex-col items-center gap-3 py-4 cursor-pointer w-full"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <Upload className="h-6 w-6" />
                        </div>
                        <div className="text-center px-4">
                            <p className="font-bold text-slate-900">Upload ID Photo</p>
                            <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                                {accept === "image/*" ? "PNG, JPG or WEBP" : accept.toUpperCase().replace(/\./g, '').replace(/,/g, ', ')} (Max 5MB)
                            </p>
                        </div>
                        <Button type="button" variant="outline" size="sm" className="mt-2 h-9 px-6 font-bold border-slate-200 bg-white">
                            Select Photo
                        </Button>
                    </div>
                )}
            </div>

            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept={accept}
                onChange={handleFileChange}
            />

            <ImageCropper
                open={isCropperOpen}
                imageSrc={tempImage || value || null}
                onClose={() => setIsCropperOpen(false)}
                onCropComplete={onChange}
                aspectRatio={aspectRatio}
            />
        </div>
    )
}

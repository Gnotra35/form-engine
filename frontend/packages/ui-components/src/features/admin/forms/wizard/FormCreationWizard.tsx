import { useState } from 'react'
import {

} from "@identity-flow/design-system"
import { Check } from "lucide-react"
import { WizardState } from './types'
import { FormAssignmentStep } from './FormAssignmentStep'
import { FormBuilderStep } from './FormBuilderStep'
import { FormReviewStep } from './FormReviewStep'

interface FormCreationWizardProps {
    onComplete: (data: WizardState) => void
    onCancel: () => void
    role?: 'ADMIN' | 'VENDOR' | 'CLIENT'
    initialData?: Partial<WizardState>
}

const STEPS = [
    { title: 'Assignment', description: 'Agent & Client' },
    { title: 'Form Builder', description: 'Add Fields' },
    { title: 'Review', description: 'Publish' }
]

export function FormCreationWizard({ onComplete, onCancel, role = 'ADMIN', initialData }: FormCreationWizardProps) {
    const [currentStep, setCurrentStep] = useState(0)
    const [wizardData, setWizardData] = useState<WizardState>({
        title: '',
        description: '',
        assigneeId: '',
        fields: [],
        isPublished: false,
        autoWorkOrder: false,
        productId: '',
        ...initialData
    })

    const handleUpdate = (updates: Partial<WizardState>) => {
        setWizardData(prev => ({ ...prev, ...updates }))
    }

    const handleNext = () => {
        if (currentStep < STEPS.length - 1) {
            setCurrentStep(prev => prev + 1)
        } else {
            handleComplete()
        }
    }

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1)
        } else {
            onCancel()
        }
    }

    const handleComplete = () => {
        const finalData = { ...wizardData, isPublished: true }
        handleUpdate(finalData)
        onComplete(finalData)
    }

    const CurrentStepComponent = [
        FormAssignmentStep,
        FormBuilderStep,
        FormReviewStep
    ][currentStep]

    return (
        <div className="space-y-8 animate-fade-in pb-10">
            {/* Stepper */}
            <div className="px-4">
                <div className="relative flex justify-between">
                    <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -z-10 -translate-y-1/2" />
                    {STEPS.map((step, index) => {
                        const isCompleted = index < currentStep
                        const isCurrent = index === currentStep
                        return (
                            <div key={index} className="flex flex-col items-center gap-2 bg-background px-2">
                                <div
                                    className={`h-10 w-10 rounded-full flex items-center justify-center font-bold border-2 transition-all
                                        ${isCompleted || isCurrent
                                            ? 'bg-primary border-primary text-primary-foreground'
                                            : 'bg-background border-slate-300 text-slate-400'}
                                    `}
                                >
                                    {isCompleted ? <Check className="h-5 w-5" /> : index + 1}
                                </div>
                                <div className="text-center">
                                    <p className={`text-sm font-bold ${isCurrent ? 'text-primary' : 'text-slate-500'}`}>
                                        {step.title}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground hidden sm:block">
                                        {step.description}
                                    </p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Step Content */}
            <div className="min-h-[500px]">
                <CurrentStepComponent
                    data={wizardData}
                    updateData={handleUpdate}
                    onNext={handleNext}
                    onBack={handleBack}
                    role={role}
                />
            </div>
        </div>
    )
}

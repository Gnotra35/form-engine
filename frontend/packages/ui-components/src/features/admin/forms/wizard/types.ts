import { FormFieldDefinition as AdminFormFieldDefinition } from '../../fields/types'

export interface WizardState {
    // Step 1: Details & Assignment
    title: string
    description: string
    assigneeId?: string
    dueDate?: string
    expiresAt?: string

    // Manufacturing / Automation
    productId?: string
    autoWorkOrder: boolean

    // Step 2: Form Structure
    fields: AdminFormFieldDefinition[]

    // Metadata
    isPublished: boolean
}

export interface WizardStepProps {
    data: WizardState
    updateData: (updates: Partial<WizardState>) => void
    onNext: () => void
    onBack: () => void
    role?: 'ADMIN' | 'VENDOR' | 'CLIENT'
}

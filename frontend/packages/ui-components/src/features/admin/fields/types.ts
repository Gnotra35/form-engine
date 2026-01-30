export type FieldType = 'text' | 'number' | 'email' | 'phone' | 'date' | 'file' | 'select' | 'textarea' | 'checkbox' | 'terms' | 'radio' | 'multiselect' | 'section' | 'signature'

export interface FieldValidation {
    required: boolean
    minLength?: number
    maxLength?: number
    pattern?: string
}

export interface FormFieldDefinition {
    id: string
    label: string
    key: string
    type: FieldType
    placeholder?: string
    options?: string[] // For select inputs
    validation: FieldValidation
    category?: 'personal' | 'professional' | 'documents' | 'other'
    allowedExtensions?: string[] // For file uploads (e.g. .jpg, .png)
    isActive: boolean
    createdAt: string
    updatedAt: string
}

export type CreateFieldInput = Omit<FormFieldDefinition, 'id' | 'createdAt' | 'updatedAt'>

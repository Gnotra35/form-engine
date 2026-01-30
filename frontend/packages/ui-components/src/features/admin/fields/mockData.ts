import { FormFieldDefinition } from './types'

export const mockFields: FormFieldDefinition[] = [
    {
        id: 'f1',
        label: 'Full Name',
        key: 'full_name',
        type: 'text',
        placeholder: 'Enter full name',
        validation: { required: true, minLength: 2 },
        category: 'personal',
        isActive: true,
        createdAt: '2024-03-10T10:00:00Z',
        updatedAt: '2024-03-10T10:00:00Z'
    },
    {
        id: 'f2',
        label: 'Email Address',
        key: 'email',
        type: 'email',
        placeholder: 'name@example.com',
        validation: { required: true },
        category: 'personal',
        isActive: true,
        createdAt: '2024-03-10T10:05:00Z',
        updatedAt: '2024-03-10T10:05:00Z'
    },
    {
        id: 'f3',
        label: 'Date of Birth',
        key: 'dob',
        type: 'date',
        validation: { required: true },
        category: 'personal',
        isActive: true,
        createdAt: '2024-03-10T11:00:00Z',
        updatedAt: '2024-03-10T11:00:00Z'
    },
    {
        id: 'f4',
        label: 'Passport Photo',
        key: 'passport_photo',
        type: 'file',
        validation: { required: true },
        category: 'documents',
        isActive: true,
        createdAt: '2024-03-11T09:00:00Z',
        updatedAt: '2024-03-11T09:00:00Z'
    },
    {
        id: 'f5',
        label: 'Department',
        key: 'department',
        type: 'select',
        options: ['HR', 'IT', 'Operations', 'Sales'],
        validation: { required: true },
        category: 'professional',
        isActive: true,
        createdAt: '2024-03-12T14:30:00Z',
        updatedAt: '2024-03-12T14:30:00Z'
    }
]

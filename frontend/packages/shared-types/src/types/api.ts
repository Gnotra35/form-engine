// Placeholder types - extend as needed
export interface ApiResponse<T = any> {
    data: T
    error?: string
}

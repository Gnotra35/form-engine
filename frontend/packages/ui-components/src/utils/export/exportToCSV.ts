
/**
 * Converts an array of objects to a CSV string and triggers a file download.
 * @param data Array of objects to export
 * @param filename Name of the file to download (without extension)
 */
export function exportToCSV(data: any[], filename: string) {
    if (!data || !data.length) {
        console.warn("No data to export")
        return
    }

    const headers = Object.keys(data[0])
    const csvContent = [
        headers.join(','), // Header row
        ...data.map(row =>
            headers.map(fieldName => {
                const value = row[fieldName]
                // Handle strings with commas or quotes
                if (typeof value === 'string') {
                    return `"${value.replace(/"/g, '""')}"`
                }
                return value
            }).join(',')
        )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `${filename}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

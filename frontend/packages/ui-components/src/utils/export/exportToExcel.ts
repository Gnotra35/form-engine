/**
 * Export batch data to Excel format
 * Uses browser's download API
 */

interface BatchEntry {
    id: string
    employeeName: string
    employeeId: string
    department: string
    designation: string
    submittedDate: string
    status: string
}

interface BatchData {
    id: string
    name: string
    sourceName: string
    entries: BatchEntry[]
}

export function exportToExcel(batch: BatchData) {
    // Create CSV content
    const headers = ['Entry ID', 'Employee Name', 'Employee ID', 'Department', 'Designation', 'Submitted Date', 'Status']
    const rows = batch.entries.map(entry => [
        entry.id,
        entry.employeeName,
        entry.employeeId,
        entry.department,
        entry.designation,
        entry.submittedDate,
        entry.status
    ])

    let csvContent = `Batch: ${batch.name}\nSource: ${batch.sourceName}\n\n`
    csvContent += headers.join(',') + '\n'
    csvContent += rows.map(row => row.join(',')).join('\n')

    // Create download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)

    link.setAttribute('href', url)
    link.setAttribute('download', `${batch.id}_${batch.sourceName.replace(/\s+/g, '_')}.csv`)
    link.style.visibility = 'hidden'

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

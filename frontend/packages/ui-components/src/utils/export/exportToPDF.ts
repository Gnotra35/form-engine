/**
 * Export batch data to PDF format
 * Uses browser's print API for PDF generation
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

export function exportToPDF(batch: BatchData) {
    // Create a printable HTML page
    const printWindow = window.open('', '', 'width=800,height=600')

    if (!printWindow) {
        alert('Please allow popups to export PDF')
        return
    }

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>${batch.name} - Print</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { color: #333; }
                .info { margin-bottom: 20px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; font-weight: bold; }
                tr:nth-child(even) { background-color: #f9f9f9; }
                .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
                @media print {
                    button { display: none; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div>
                    <h1>${batch.name}</h1>
                    <div class="info">
                        <strong>Source:</strong> ${batch.sourceName}<br>
                        <strong>Total Entries:</strong> ${batch.entries.length}<br>
                        <strong>Generated:</strong> ${new Date().toLocaleString()}
                    </div>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Entry ID</th>
                        <th>Employee Name</th>
                        <th>Employee ID</th>
                        <th>Department</th>
                        <th>Designation</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${batch.entries.map(entry => `
                        <tr>
                            <td>${entry.id}</td>
                            <td>${entry.employeeName}</td>
                            <td>${entry.employeeId}</td>
                            <td>${entry.department}</td>
                            <td>${entry.designation}</td>
                            <td>${entry.status.toUpperCase()}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <script>
                window.onload = function() {
                    window.print();
                };
            </script>
        </body>
        </html>
    `

    printWindow.document.write(htmlContent)
    printWindow.document.close()
}

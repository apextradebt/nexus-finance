# Opens the workbook in Excel, recalculates every formula, saves it and exports a PDF for a visual check.
param([string]$Path = "Nexus-Budget-12-mois.xlsx")
$full = (Resolve-Path $Path).Path
$pdf = [IO.Path]::ChangeExtension($full, ".pdf")
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false
$xl.DisplayAlerts = $false
try {
    $wb = $xl.Workbooks.Open($full)
    $xl.CalculateFull()
    $wb.Save()
    $wb.ExportAsFixedFormat(0, $pdf)
    $wb.Close($false)
    "recalculated $full"
    "pdf $pdf"
} finally {
    $xl.Quit()
    [Runtime.InteropServices.Marshal]::ReleaseComObject($xl) | Out-Null
}

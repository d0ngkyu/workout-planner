# Run interactively on the signing PC. No secrets are printed or uploaded.
param([string]$KeyDirectory = 'C:\Users\PC\Documents\Codex\signing\workout')
$ErrorActionPreference = 'Stop'
$keytool = 'C:\Program Files\Java\jdk-21.0.11\bin\keytool.exe'
if (!(Test-Path -LiteralPath $keytool)) { throw 'Install JDK 21 and update the keytool path in this script.' }
$destination = Read-Host 'Full path on your backup USB, e.g. E:\workout-backup.p12'
if (![IO.Path]::IsPathRooted($destination) -or (Test-Path -LiteralPath $destination)) { throw 'Use an absolute path to a NEW file; existing files are never overwritten.' }
$password = Read-Host 'New backup password (at least 12 characters; save in password manager)' -AsSecureString
$confirmation = Read-Host 'Repeat backup password' -AsSecureString
try {
    $env:WORKOUT_BACKUP_PASSWORD = [Net.NetworkCredential]::new('', $password).Password
    $confirmText = [Net.NetworkCredential]::new('', $confirmation).Password
    if ($env:WORKOUT_BACKUP_PASSWORD.Length -lt 12 -or $env:WORKOUT_BACKUP_PASSWORD -cne $confirmText) { throw 'Passwords differ or are too short.' }
    $confirmText = $null
    $secret = (Get-Content -Raw -LiteralPath (Join-Path $KeyDirectory 'workout-password.dpapi')).Trim() | ConvertTo-SecureString
    $env:WORKOUT_KEY_PASSWORD = [Net.NetworkCredential]::new('', $secret).Password
    & $keytool -importkeystore -srckeystore (Join-Path $KeyDirectory 'workout.p12') -srcstoretype PKCS12 -srcalias workout -srcstorepass:env WORKOUT_KEY_PASSWORD -destkeystore $destination -deststoretype PKCS12 -destalias workout -deststorepass:env WORKOUT_BACKUP_PASSWORD -destkeypass:env WORKOUT_BACKUP_PASSWORD -noprompt
    if ($LASTEXITCODE -ne 0) { throw 'Backup export failed. Keep the original key.' }
    $cert = "$destination.cer"
    if (Test-Path -LiteralPath $cert) { throw 'Certificate output already exists; backup created but verification pending.' }
    & $keytool -exportcert -alias workout -keystore $destination -storepass:env WORKOUT_BACKUP_PASSWORD -file $cert
    if ($LASTEXITCODE -ne 0) { throw 'Backup read-back failed. Keep the original key.' }
    $expected = 'E0A3F7DCCA9F015DE83FCDC8AC3F8E7A185ABCE259214E95F58F876D84688D68'
    if ((Get-FileHash -LiteralPath $cert -Algorithm SHA256).Hash -ne $expected) { throw 'Wrong backup certificate. Keep the original key.' }
    Write-Host 'Backup verified. Store the USB offline and save its password separately. Never upload this key to GitHub or chat.'
} finally {
    Remove-Item Env:WORKOUT_KEY_PASSWORD,Env:WORKOUT_BACKUP_PASSWORD -ErrorAction SilentlyContinue
    $confirmText = $null
    $password.Dispose(); $confirmation.Dispose()
}

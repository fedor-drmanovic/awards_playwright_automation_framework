param(
    [switch]$SkipDocker,
    [switch]$SkipNodeModules,
    [switch]$SkipVSCode
)

Write-Host "Setting up Playwright Automation Framework with VS Code for Windows 11 Pro..." -ForegroundColor Green

# Check if running as Administrator
if (-NOT ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")) {
    Write-Warning "This script requires Administrator privileges. Please run as Administrator."
    exit 1
}

# Install Chocolatey if not present
if (!(Get-Command choco -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Chocolatey..." -ForegroundColor Yellow
    Set-ExecutionPolicy Bypass -Scope Process -Force
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
    iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1'))
}

# Install Node.js if not present
if (!(Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Node.js..." -ForegroundColor Yellow
    choco install nodejs -y
}

# Install Git if not present
if (!(Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Git..." -ForegroundColor Yellow
    choco install git -y
}

# Install VS Code if not present and not skipped
if (!$SkipVSCode -and !(Get-Command code -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Visual Studio Code..." -ForegroundColor Yellow
    choco install vscode -y
}

# Install Docker Desktop if not present and not skipped
if (!$SkipDocker -and !(Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Docker Desktop..." -ForegroundColor Yellow
    choco install docker-desktop -y
    Write-Host "Please restart your computer after Docker Desktop installation completes." -ForegroundColor Red
}

# Create project directories
Write-Host "Creating project structure..." -ForegroundColor Yellow
$directories = @(
    "tests\api",
    "tests\e2e", 
    "tests\integration",
    "pages",
    "utils", 
    "config",
    "docker\test-env",
    "docker\compose",
    "reports\screenshots",
    "fixtures",
    "scripts",
    ".vscode"
)

foreach ($dir in $directories) {
    if (!(Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force
        Write-Host "Created directory: $dir" -ForegroundColor Green
    }
}

# Install npm dependencies if not skipped
if (!$SkipNodeModules) {
    Write-Host "Installing npm dependencies..." -ForegroundColor Yellow
    npm install
}

# Install VS Code extensions
if (!$SkipVSCode -and (Get-Command code -ErrorAction SilentlyContinue)) {
    Write-Host "Installing VS Code extensions..." -ForegroundColor Yellow
    $extensions = @(
        "ms-playwright.playwright",
        "ms-vscode.vscode-node-azure-pack",
        "ms-azuretools.vscode-docker",
        "ms-vscode.powershell",
        "esbenp.prettier-vscode",
        "bradlc.vscode-tailwindcss"
    )
    
    foreach ($ext in $extensions) {
        Write-Host "Installing extension: $ext" -ForegroundColor Cyan
        code --install-extension $ext
    }
}

Write-Host "Windows 11 Pro setup with VS Code completed successfully!" -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Restart your computer if Docker was installed" -ForegroundColor White
Write-Host "2. Configure Docker Desktop settings" -ForegroundColor White
Write-Host "3. Open project in VS Code: code ." -ForegroundColor White
Write-Host "4. Run 'claude doctor' to verify Claude Code setup" -ForegroundColor White
Write-Host "5. Run 'npm run test' to verify the framework" -ForegroundColor White
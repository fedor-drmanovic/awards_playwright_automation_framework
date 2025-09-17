# PowerShell script to commit and push changes to GitHub
# This script respects .gitignore and includes safety checks

param(
    [Parameter(Mandatory=$true)]
    [string]$CommitMessage,
    
    [Parameter(Mandatory=$false)]
    [string]$Branch = "main",
    
    [Parameter(Mandatory=$false)]
    [switch]$DryRun,
    
    [Parameter(Mandatory=$false)]
    [switch]$Force
)

function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    Write-Host $Message -ForegroundColor $Color
}

function Show-GitStatus {
    Write-ColorOutput "`n=== Current Git Status ===" "Yellow"
    git status --porcelain
}

function Show-ChangedFiles {
    Write-ColorOutput "`n=== Files to be committed ===" "Cyan"
    git diff --cached --name-only
    
    Write-ColorOutput "`n=== Unstaged changes (will NOT be committed) ===" "Red"
    git diff --name-only
    
    Write-ColorOutput "`n=== Untracked files ===" "Magenta"
    git ls-files --others --exclude-standard
}

function Test-GitignoreRespected {
    Write-ColorOutput "`n=== Checking .gitignore compliance ===" "Yellow"
    
    # Get files that would be committed
    $stagedFiles = git diff --cached --name-only
    
    # Check if any staged files should be ignored
    foreach ($file in $stagedFiles) {
        $ignored = git check-ignore $file 2>$null
        if ($ignored) {
            Write-ColorOutput "WARNING: File '$file' is staged but matches .gitignore patterns!" "Red"
            return $false
        }
    }
    
    Write-ColorOutput "All staged files respect .gitignore rules" "Green"
    return $true
}

function Confirm-Commit {
    if ($Force) {
        return $true
    }
    
    Write-ColorOutput "`n=== Commit Preview ===" "Yellow"
    Write-ColorOutput "Branch: $Branch" "Cyan"
    Write-ColorOutput "Message: $CommitMessage" "Cyan"
    
    Show-ChangedFiles
    
    $confirm = Read-Host "`nProceed with commit and push? (y/N)"
    return ($confirm -eq "y" -or $confirm -eq "Y")
}

# Main script execution
try {
    Write-ColorOutput "Git Commit and Push Script" "Green"
    Write-ColorOutput "==========================" "Green"
    
    # Check if we're in a git repository
    if (!(Test-Path ".git")) {
        throw "Not in a git repository!"
    }
    
    # Show current status
    Show-GitStatus
    
    # Stage all changes (respects .gitignore automatically)
    Write-ColorOutput "`nStaging changes..." "Yellow"
    git add .
    
    # Verify no ignored files are staged
    if (!(Test-GitignoreRespected)) {
        throw "Gitignore violations detected! Aborting commit."
    }
    
    # Check if there are any changes to commit
    $stagedChanges = git diff --cached --name-only
    if (!$stagedChanges) {
        Write-ColorOutput "No changes to commit!" "Yellow"
        exit 0
    }
    
    if ($DryRun) {
        Write-ColorOutput "`nDRY RUN MODE - No changes will be made" "Magenta"
        Show-ChangedFiles
        Write-ColorOutput "`nWould commit with message: '$CommitMessage'" "Cyan"
        Write-ColorOutput "Would push to branch: '$Branch'" "Cyan"
        exit 0
    }
    
    # Confirm commit
    if (!(Confirm-Commit)) {
        Write-ColorOutput "Commit cancelled by user" "Red"
        exit 1
    }
    
    # Ensure we're on the correct branch
    $currentBranch = git branch --show-current
    if ($currentBranch -ne $Branch) {
        Write-ColorOutput "Switching from '$currentBranch' to '$Branch'" "Yellow"
        git checkout $Branch
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to switch to branch '$Branch'"
        }
    }
    
    # Commit changes
    Write-ColorOutput "`nCommitting changes..." "Yellow"
    git commit -m $CommitMessage
    if ($LASTEXITCODE -ne 0) {
        throw "Commit failed!"
    }
    
    # Push to GitHub
    Write-ColorOutput "`nPushing to GitHub..." "Yellow"
    git push origin $Branch
    if ($LASTEXITCODE -ne 0) {
        throw "Push failed!"
    }
    
    Write-ColorOutput "`nSuccessfully committed and pushed to GitHub!" "Green"
    Write-ColorOutput "Branch: $Branch" "Cyan"
    Write-ColorOutput "Commit: $CommitMessage" "Cyan"
    
    # Show final status
    Write-ColorOutput "`n=== Final Status ===" "Yellow"
    git status --porcelain
    
} catch {
    Write-ColorOutput "`nError: $_" "Red"
    exit 1
}
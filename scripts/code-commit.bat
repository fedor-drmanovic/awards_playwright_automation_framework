@echo off
REM Batch file wrapper for code-commit.ps1 PowerShell script
REM Usage: code-commit.bat "commit message" [branch] [--dry-run] [--force]

setlocal enabledelayedexpansion

REM Check if commit message is provided
if "%~1"=="" (
    echo Error: Commit message is required
    echo Usage: code-commit.bat "commit message" [branch] [--dry-run] [--force]
    echo Examples:
    echo   code-commit.bat "Add new feature"
    echo   code-commit.bat "Fix bug" develop
    echo   code-commit.bat "Test commit" main --dry-run
    echo   code-commit.bat "Quick fix" main --force
    exit /b 1
)

REM Set default values
set "COMMIT_MESSAGE=%~1"
set "BRANCH=main"
set "DRY_RUN="
set "FORCE="

REM Parse arguments
shift
:parse_args
if "%~1"=="" goto :run_script
if "%~1"=="--dry-run" (
    set "DRY_RUN=-DryRun"
) else if "%~1"=="--force" (
    set "FORCE=-Force"
) else (
    set "BRANCH=%~1"
)
shift
goto :parse_args

:run_script
REM Build PowerShell command
set "PS_COMMAND=powershell -ExecutionPolicy Bypass -File ./scripts/code-commit.ps1 -CommitMessage \"%COMMIT_MESSAGE%\" -Branch \"%BRANCH%\" %DRY_RUN% %FORCE%"

REM Execute the PowerShell script
echo Running: %PS_COMMAND%
%PS_COMMAND%

REM Exit with the same code as PowerShell script
exit /b %ERRORLEVEL%
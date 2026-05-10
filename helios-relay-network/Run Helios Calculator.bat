@echo off
setlocal

cd /d "%~dp0"

echo Helios Relay Network Calculator
echo ===============================
echo.

set "VENV_PY=%CD%\.venv\Scripts\python.exe"
set "CODEX_PY=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"

if not exist "%VENV_PY%" (
    echo First run setup: creating local Python environment in .venv...
    where py >nul 2>nul
    if not errorlevel 1 (
        py -3 -m venv .venv
    ) else (
        where python >nul 2>nul
        if not errorlevel 1 (
            python -m venv .venv
        ) else (
            where python3 >nul 2>nul
            if not errorlevel 1 (
                python3 -m venv .venv
            ) else (
                if exist "%CODEX_PY%" (
                    "%CODEX_PY%" -m venv .venv
                ) else (
                    echo ERROR: Python was not found. Install Python 3, then run this again.
                    echo.
                    if /I not "%HELIOS_NO_PAUSE%"=="1" pause
                    exit /b 1
                )
            )
        )
    )
)

if not exist "%VENV_PY%" (
    echo ERROR: Could not create .venv. Check your Python installation.
    echo.
    if /I not "%HELIOS_NO_PAUSE%"=="1" pause
    exit /b 1
)

echo Checking calculator dependencies...
"%VENV_PY%" -c "import pandas, matplotlib, pytest" >nul 2>nul
if errorlevel 1 (
    echo Installing calculator dependencies...
    "%VENV_PY%" -m pip install -r requirements.txt
    if errorlevel 1 (
        echo.
        echo ERROR: Dependency installation failed.
        if /I not "%HELIOS_NO_PAUSE%"=="1" pause
        exit /b 1
    )
) else (
    echo Dependencies ready.
)

echo.
echo Running simulation...
"%VENV_PY%" main.py
if errorlevel 1 (
    echo.
    echo ERROR: Simulation failed.
    if /I not "%HELIOS_NO_PAUSE%"=="1" pause
    exit /b 1
)

echo.
echo Done.
echo Summary report: %CD%\outputs\summary_report.txt
echo Visual report:  %CD%\outputs\viz\index.html
echo.

if /I not "%HELIOS_NO_OPEN%"=="1" (
    if exist "%CD%\outputs\viz\index.html" (
        echo Opening visual report in your default browser...
        start "" "%CD%\outputs\viz\index.html"
    )
)

echo.
if /I not "%HELIOS_NO_PAUSE%"=="1" pause

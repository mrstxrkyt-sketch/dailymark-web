# Desktop source

This directory is outside the Render publish directory. It is optional for the website.
The build folder contains the Windows sources and the compiled-in standalone HTML, including the shared scene module. Open release.ps1 in PowerShell to review its dependencies. Run it on Windows with .NET Framework 4 and the matching Office WebView2 references set in build3.ps1, Setup.cs and DailyMark.cs. The script creates an outputs directory and tests extraction to an isolated TestSetup folder. Copy the built installer to public/DailyMark-5-Setup.exe when updating the download. The browser fallback is selected on PCs missing the Office components. Sign the installer before public release.

The renderer folder contains the shared module, Rust subset compiler, source and host. Both desktop and web apps embed the scene module in their HTML. The current native host uses the system WebView for compositing and text. The Mac source and portable edition are in public/DailyMark-Mac.zip. Open its README for local build instructions.

To reproduce the nested-list UI tests copy nested.txt to checks.txt and run build3.ps1 -TestApp. This uses the dedicated Trial3 test directory and creates sample data only there.

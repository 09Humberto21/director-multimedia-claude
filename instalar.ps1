<#
  Instalador del Director Multimedia para Claude Code (Windows 10/11).

  Uso (en PowerShell, dentro de la carpeta del repositorio):
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -Carpeta "D:\Mi Editor"     # otra carpeta de trabajo
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -SinSkillsExtra              # sin las skills de la comunidad
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -ConOidos                    # earshot con oídos para revisar la mezcla (~2.5 GB)

  Se puede ejecutar varias veces: no borra tus proyectos, tu perfil.md ni tu config.json.
#>
param(
  [string]$Carpeta = (Join-Path ([Environment]::GetFolderPath("Desktop")) "Editor IA"),
  [string]$ModeloWhisper = "medium",
  [switch]$SinSkillsExtra,
  [switch]$SinSonidoPro,     # no instalar earshot
  [switch]$ConOidos,         # earshot con oídos (torch CPU + modelos de escucha, ~2.5 GB)
  [string]$DestinoClaude = (Join-Path $HOME ".claude")   # solo para pruebas: otra carpeta en lugar de ~\.claude
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$REPO = $PSScriptRoot
$CLAUDE = $DestinoClaude
$SKILL = Join-Path $CLAUDE "skills\director-multimedia"
$utf8 = New-Object Text.UTF8Encoding $false

function Paso($n, $txt) { Write-Host ""; Write-Host "[$n/12] $txt" -ForegroundColor Cyan }
function Ok($txt) { Write-Host "   OK  $txt" -ForegroundColor Green }
function Aviso($txt) { Write-Host "   !!  $txt" -ForegroundColor Yellow }
function Refrescar-Path { $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") }
function Tiene($cmd) { $null -ne (Get-Command $cmd -ErrorAction SilentlyContinue) }
function Descargar($url, $destino) {
  for ($i = 1; $i -le 3; $i++) {
    try { Invoke-WebRequest -Uri $url -OutFile $destino -UseBasicParsing; if ((Get-Item $destino).Length -gt 0) { return } } catch { Start-Sleep -Seconds 2 }
  }
  throw "No se pudo descargar $url"
}

Write-Host "=== Director Multimedia para Claude Code ===" -ForegroundColor Magenta
Write-Host "Carpeta de trabajo: $Carpeta"

# ─────────────────────────────────────────────
Paso 1 "Programas base (Python 3.12, Node.js, FFmpeg) con winget"
if (-not (Tiene "winget")) { throw "No encuentro 'winget'. Instala 'App Installer' desde Microsoft Store y vuelve a ejecutar." }
$paquetes = @(
  @{ id = "Python.Python.3.12"; prueba = { (Tiene "py") -and ((& py -3.12 --version 2>$null) -match "3\.12") } },
  @{ id = "OpenJS.NodeJS.LTS"; prueba = { Tiene "node" } },
  @{ id = "Gyan.FFmpeg"; prueba = { (Tiene "ffmpeg") -and (Tiene "ffprobe") } }
)
foreach ($p in $paquetes) {
  if (& $p.prueba) { Ok "$($p.id) ya está" ; continue }
  Write-Host "   instalando $($p.id)…"
  winget install --id $p.id -e --accept-source-agreements --accept-package-agreements --silent | Out-Null
  Refrescar-Path
  if (& $p.prueba) { Ok "$($p.id) instalado" } else { Aviso "$($p.id) se instaló, pero hay que CERRAR y ABRIR PowerShell y volver a ejecutar este instalador." ; exit 1 }
}
$PY = (& py -3.12 -c "import sys; print(sys.executable)").Trim()
Ok "Python: $PY"

# ─────────────────────────────────────────────
Paso 2 "Librerías de Python (Faster-Whisper, MediaPipe, OpenCV, Pillow, NumPy)"
& $PY -m pip install --upgrade pip --quiet
& $PY -m pip install -r (Join-Path $REPO "requirements.txt") --quiet
if ($LASTEXITCODE -ne 0) { throw "Falló pip install" }
& $PY -c "import faster_whisper, mediapipe, cv2, PIL, numpy; print('   OK  librerías de Python listas')"

# ─────────────────────────────────────────────
Paso 3 "Copiando la skill y los comandos a $CLAUDE"
New-Item -ItemType Directory -Force (Join-Path $CLAUDE "skills"), (Join-Path $CLAUDE "commands") | Out-Null
$guardar = @{}
foreach ($f in "perfil.md", "config.json") {
  $p = Join-Path $SKILL $f
  if (Test-Path $p) { $guardar[$f] = [IO.File]::ReadAllText($p) }
}
# Actualiza en el mismo lugar: conserva node_modules, fuentes, modelo, perfil.md y config.json
New-Item -ItemType Directory -Force $SKILL | Out-Null
Copy-Item (Join-Path $REPO "claude\skills\director-multimedia\*") $SKILL -Recurse -Force
foreach ($k in $guardar.Keys) { [IO.File]::WriteAllText((Join-Path $SKILL $k), $guardar[$k], $utf8); Ok "conservado tu $k" }
Get-ChildItem (Join-Path $REPO "claude\commands") -Filter *.md | ForEach-Object {
  $dest = Join-Path $CLAUDE "commands\$($_.Name)"
  if ((Test-Path $dest) -and ((Get-FileHash $dest).Hash -ne (Get-FileHash $_.FullName).Hash)) { Copy-Item $dest "$dest.respaldo" -Force }
  Copy-Item $_.FullName $dest -Force
}
Ok "comandos: /clip /director /predicacion /recap /referencia /configurar"

# ─────────────────────────────────────────────
Paso 4 "Carpeta de trabajo y config.json"
foreach ($d in "00_Marca", "Crudos", "Referencia", "Proyectos", "Generados", "Biblioteca\SFX\micro", "Exportados\Reels_TikTok_Shorts_9x16", "Exportados\YouTube_Facebook_16x9") {
  New-Item -ItemType Directory -Force (Join-Path $Carpeta $d) | Out-Null
}
$cfgPath = Join-Path $SKILL "config.json"
if (Test-Path $cfgPath) { $cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json } else { $cfg = New-Object PSObject }
$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$valores = [ordered]@{ raiz = $Carpeta; python = $PY; chrome = $chrome; whisper_modelo = $ModeloWhisper }
foreach ($k in $valores.Keys) { $cfg | Add-Member -NotePropertyName $k -NotePropertyValue $valores[$k] -Force }
[IO.File]::WriteAllText($cfgPath, ($cfg | ConvertTo-Json), $utf8)
Ok "config.json -> raiz: $Carpeta"
if (-not $chrome) { Aviso "No encontré Google Chrome: Remotion descargará su propio navegador la primera vez (necesita internet)." }

# ─────────────────────────────────────────────
Paso 5 "Motor de video Remotion (npm install, una sola vez para todos los proyectos)"
Push-Location (Join-Path $SKILL "motor_remotion")
npm install --no-audit --no-fund --loglevel=error
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Falló npm install" }
Pop-Location
Ok "Remotion listo"

# ─────────────────────────────────────────────
Paso 6 "Tipografías (Google Fonts, licencia OFL)"
$fuentes = Join-Path $SKILL "plantilla_clip\remotion\public\fonts"
New-Item -ItemType Directory -Force $fuentes | Out-Null
$gf = "https://github.com/google/fonts/raw/main/ofl"
$lista = [ordered]@{
  "Montserrat-VF.ttf" = "montserrat/Montserrat%5Bwght%5D.ttf"; "Montserrat-Italic-VF.ttf" = "montserrat/Montserrat-Italic%5Bwght%5D.ttf"
  "Inter-VF.ttf" = "inter/Inter%5Bopsz,wght%5D.ttf"; "CormorantGaramond.ttf" = "cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf"
  "DMSerifDisplay-Regular.ttf" = "dmserifdisplay/DMSerifDisplay-Regular.ttf"; "DMSerifDisplay-Italic.ttf" = "dmserifdisplay/DMSerifDisplay-Italic.ttf"
  "PlayfairDisplay-Italic-VF.ttf" = "playfairdisplay/PlayfairDisplay-Italic%5Bwght%5D.ttf"; "InstrumentSerif-Regular.ttf" = "instrumentserif/InstrumentSerif-Regular.ttf"
  "InstrumentSerif-Italic.ttf" = "instrumentserif/InstrumentSerif-Italic.ttf"; "Anton-Regular.ttf" = "anton/Anton-Regular.ttf"
  "GreatVibes-Regular.ttf" = "greatvibes/GreatVibes-Regular.ttf"
}
foreach ($k in $lista.Keys) { if (-not (Test-Path "$fuentes\$k")) { Descargar "$gf/$($lista[$k])" "$fuentes\$k" } }
# "Heavy" y "Hand": se copian de las fuentes de TU Windows (Segoe UI Black e Ink Free); si no existen, alternativas OFL
$win = Join-Path $env:WINDIR "Fonts"
if (Test-Path "$win\seguibl.ttf") { Copy-Item "$win\seguibl.ttf" "$fuentes\Heavy.ttf" -Force } else { Descargar "$gf/archivoblack/ArchivoBlack-Regular.ttf" "$fuentes\Heavy.ttf" }
if (Test-Path "$win\Inkfree.ttf") { Copy-Item "$win\Inkfree.ttf" "$fuentes\Hand.ttf" -Force } else { Descargar "$gf/caveat/Caveat%5Bwght%5D.ttf" "$fuentes\Hand.ttf" }
Ok "$((Get-ChildItem $fuentes -Filter *.ttf).Count) tipografías"

# ─────────────────────────────────────────────
Paso 7 "Modelo de recorte de personas (MediaPipe Selfie Segmenter, Apache 2.0)"
$modelo = Join-Path $SKILL "plantilla_clip\modelos\selfie_segmenter.tflite"
if (-not (Test-Path $modelo)) { Descargar "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite" $modelo }
Ok "modelo listo"

# ─────────────────────────────────────────────
Paso 8 "Efectos de sonido propios (8 principales + 6 micro)"
$sfx = Join-Path $Carpeta "Biblioteca\SFX"
if ((Get-ChildItem $sfx -Filter *.wav -ErrorAction SilentlyContinue).Count -ge 8) { Ok "ya tienes efectos en $sfx (no los toco)" }
else { & $PY (Join-Path $SKILL "scripts\crear_sfx.py") $sfx | Out-Null; Ok "efectos creados en $sfx" }

# ─────────────────────────────────────────────
Paso 9 "Skills de la comunidad (Remotion, diseño premium, movimiento, FFmpeg)"
if ($SinSkillsExtra) { Aviso "omitidas (-SinSkillsExtra)" }
else {
  $extras = @(
    @{ repo = "remotion-dev/skills"; nombres = @("remotion-best-practices", "remotion-captions", "remotion-elements", "remotion-render", "remotion-create", "remotion-studio", "remotion-multimedia") },
    @{ repo = "anthropics/skills"; nombres = @("canvas-design", "frontend-design") },
    @{ repo = "digitalsamba/claude-code-video-toolkit"; nombres = @("video-design") },
    @{ repo = "kajisho5/ffmpeg-skill"; nombres = @("ffmpeg-skill") },
    # Diseño premium (UI/UX de lujo -> video): dirección de arte, jerarquía, materiales y movimiento
    @{ repo = "Leonxlnx/taste-skill"; nombres = @("taste-skill") },
    @{ repo = "pbakaus/impeccable"; nombres = @("impeccable") },
    @{ repo = "nextlevelbuilder/ui-ux-pro-max-skill"; nombres = @("ui-ux-pro-max", "design-system") },
    @{ repo = "Dammyjay93/interface-design"; nombres = @("interface-design") },
    @{ repo = "emilkowalski/skills"; nombres = @("apple-design", "choreograph", "animation-vocabulary", "emil-design-eng", "learn-taste") }
  )
  $tmp = Join-Path $env:TEMP ("dm_skills_" + [guid]::NewGuid().ToString("N"))
  New-Item -ItemType Directory $tmp | Out-Null
  foreach ($e in $extras) {
    try {
      $zip = Join-Path $tmp (($e.repo -replace "/", "_") + ".zip")
      Descargar "https://github.com/$($e.repo)/archive/HEAD.zip" $zip
      $dir = Join-Path $tmp ($e.repo -replace "/", "_")
      New-Item -ItemType Directory -Force $dir | Out-Null
      # Solo se extrae la carpeta de cada skill (algunos repositorios tienen rutas demasiado largas para Windows)
      $entradas = @(& { $ErrorActionPreference = "Continue"; tar -tf $zip 2>$null })
      foreach ($n in $e.nombres) {
        $dest = Join-Path $CLAUDE "skills\$n"
        if (Test-Path $dest) { Ok "$n ya instalada"; continue }
        $skillMd = $entradas | Where-Object { $_ -match "(^|/)$([regex]::Escape($n))/SKILL\.md$" } | Sort-Object @{ e = { if ($_ -match "/\.claude/skills/") { 0 } else { 1 } } }, Length | Select-Object -First 1
        if (-not $skillMd -and $n -eq "ffmpeg-skill") { $skillMd = $entradas | Where-Object { $_ -match "^[^/]+/SKILL\.md$" } | Select-Object -First 1 }
        if (-not $skillMd) { Aviso "$n no encontrada en $($e.repo) (puedes instalarla a mano)"; continue }
        $carpetaZip = $skillMd.Substring(0, $skillMd.Length - "SKILL.md".Length)
        & { $ErrorActionPreference = "Continue"; tar -xf $zip -C $dir $carpetaZip 2>$null }
        $origen = Join-Path $dir ($carpetaZip.TrimEnd("/") -replace "/", "\")
        if (Test-Path (Join-Path $origen "SKILL.md")) { Copy-Item $origen $dest -Recurse; Ok "$n" } else { Aviso "$n no se pudo extraer" }
      }
    } catch { Aviso "no se pudo instalar desde $($e.repo): $($_.Exception.Message)" }
  }
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}

# ─────────────────────────────────────────────
Paso 10 "Sonido pro: earshot (MIT) + skills earshot y real-sound"
if ($SinSonidoPro) { Aviso "omitido (-SinSonidoPro)" }
else {
  try {
    $herr = Join-Path $HOME "herramientas"
    $ear = Join-Path $herr "earshot"
    if (-not (Test-Path (Join-Path $ear "pyproject.toml"))) {
      New-Item -ItemType Directory -Force $herr | Out-Null
      $zip = Join-Path $env:TEMP "earshot.zip"
      Descargar "https://github.com/Leonxlnx/earshot/archive/HEAD.zip" $zip
      $tmpE = Join-Path $env:TEMP ("earshot_" + [guid]::NewGuid().ToString("N"))
      New-Item -ItemType Directory $tmpE | Out-Null
      & { $ErrorActionPreference = "Continue"; tar -xf $zip -C $tmpE 2>$null }
      Move-Item (Get-ChildItem $tmpE -Directory | Select-Object -First 1).FullName $ear
      Remove-Item $tmpE, $zip -Recurse -Force -ErrorAction SilentlyContinue
    }
    $epy = Join-Path $ear ".venv\Scripts\python.exe"
    if (-not (Test-Path $epy)) { & $PY -m venv (Join-Path $ear ".venv") }
    & $epy -m pip install --upgrade pip --quiet
    Push-Location $ear
    if ($ConOidos) {
      & $epy -m pip install torch --index-url https://download.pytorch.org/whl/cpu --quiet
      & $epy -m pip install -e ".[listen,measure,images,mcp]" --quiet
    } else { & $epy -m pip install -e ".[measure,images,mcp]" --quiet }
    Pop-Location
    foreach ($n in "earshot", "real-sound") {
      $dest = Join-Path $CLAUDE "skills\$n"
      if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
      Copy-Item (Join-Path $ear "skills\$n") $dest -Recurse
    }
    # real-sound usa {{PY}} como marcador del Python que tiene earshot
    Get-ChildItem (Join-Path $CLAUDE "skills\real-sound") -Recurse -File | ForEach-Object {
      $t = [IO.File]::ReadAllText($_.FullName)
      if ($t.Contains("{{PY}}")) { [IO.File]::WriteAllText($_.FullName, $t.Replace("{{PY}}", $epy), $utf8) }
    }
    $cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $cfg | Add-Member -NotePropertyName earshot_py -NotePropertyValue $epy -Force
    [IO.File]::WriteAllText($cfgPath, ($cfg | ConvertTo-Json), $utf8)
    New-Item -ItemType Directory -Force (Join-Path $Carpeta "Biblioteca\SFX\earshot") | Out-Null
    Ok "earshot listo ($epy)$(if ($ConOidos) { ' con oídos' } else { '; para los oídos vuelve a ejecutar con -ConOidos' })"
  } catch { Aviso "earshot no se pudo instalar: $($_.Exception.Message). Los videos usan los efectos clásicos." }
}

# ─────────────────────────────────────────────
Paso 11 "Instrucciones globales (CLAUDE.md)"
$global = Join-Path $CLAUDE "CLAUDE.md"
$bloque = [IO.File]::ReadAllText((Join-Path $REPO "claude\CLAUDE.md"))
if (-not (Test-Path $global)) { [IO.File]::WriteAllText($global, $bloque, $utf8); Ok "CLAUDE.md creado" }
elseif ((Get-Content $global -Raw) -notmatch "director-multimedia:inicio") { Add-Content $global ("`r`n" + $bloque) -Encoding UTF8; Ok "sección agregada al final de tu CLAUDE.md (no se borró nada)" }
else { Ok "tu CLAUDE.md ya tiene la sección" }

# ─────────────────────────────────────────────
Paso 12 "Verificación"
$fallas = 0
foreach ($c in "ffmpeg", "ffprobe", "node", "npm") { if (Tiene $c) { Ok $c } else { Aviso "falta $c"; $fallas++ } }
if (Test-Path (Join-Path $SKILL "motor_remotion\node_modules\remotion")) { Ok "Remotion" } else { Aviso "falta Remotion"; $fallas++ }
if ((Get-ChildItem (Join-Path $Carpeta "Biblioteca\SFX\micro") -Filter *.wav).Count -ge 6) { Ok "efectos de sonido" } else { Aviso "faltan micro efectos"; $fallas++ }
Write-Host ""
if ($fallas -eq 0) {
  Write-Host "LISTO. Siguientes pasos:" -ForegroundColor Green
  Write-Host "  1. Abre Claude Code en la carpeta '$Carpeta'."
  Write-Host "  2. Escribe /configurar  (Claude te pregunta el nombre de tu ministerio, colores, redes y logo)."
  Write-Host "  3. Sube un clip de ~3 minutos a 'Crudos' y escribe /clip"
  Write-Host "  La primera transcripción descarga el modelo de Whisper ($ModeloWhisper, ~1.5 GB)."
} else { Write-Host "Terminó con $fallas aviso(s). Cierra y abre PowerShell y vuelve a ejecutar el instalador." -ForegroundColor Yellow }

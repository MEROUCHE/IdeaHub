# IdeaHub demo data: creates sample members, ideas, votes and comments through the API,
# so the feed, details and admin screens have something to show.
# Usage (Windows PowerShell, from the repo root):
#   powershell -ExecutionPolicy Bypass -File .\scripts\seed-demo.ps1 -Base "http://localhost:8080/api" -AdminUser admin -AdminPass "your-admin-password"
# Run it once. It stops if the feed already has ideas, unless you add -Force.
# Demo members: amina, samir, ryes, lina, omar. Their password is Password123.

param(
  [string]$Base = "http://localhost:8080/api",
  [string]$AdminUser = "admin",
  [string]$AdminPass = "change-me-admin-password",
  [switch]$Force
)

function New-Session { New-Object Microsoft.PowerShell.Commands.WebRequestSession }

function Call([string]$Method, [string]$Path, $Body = $null, $Session = $null) {
  $p = @{ Uri = "$Base$Path"; Method = $Method; UseBasicParsing = $true }
  if ($null -ne $Body) { $p.Body = ($Body | ConvertTo-Json -Compress); $p.ContentType = "application/json" }
  if ($null -ne $Session) { $p.WebSession = $Session }
  $status = 0
  $text = ""
  try {
    $r = Invoke-WebRequest @p
    $status = [int]$r.StatusCode
    $text = $r.Content
  } catch {
    $resp = $_.Exception.Response
    if ($null -eq $resp) { throw }
    $status = [int]$resp.StatusCode
    $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
    $text = $reader.ReadToEnd()
  }
  $json = $null
  if ($text) { try { $json = $text | ConvertFrom-Json } catch { } }
  [pscustomobject]@{ Status = $status; Json = $json; Text = $text }
}

function Must($Result, [int]$Expected, [string]$What) {
  if ($Result.Status -ne $Expected) {
    Write-Host "FAILED: $What (expected $Expected, got $($Result.Status)) $($Result.Text)" -ForegroundColor Red
    exit 1
  }
}

$pw = "Password123"

$feed = Call GET "/ideas?size=1"
Must $feed 200 "read the feed"
if ($feed.Json.totalElements -gt 0 -and -not $Force) {
  Write-Host "The feed already has ideas. Run again with -Force to add the demo data anyway."
  exit 0
}

Write-Host "Creating members..."
$people = @(
  @{ U = "amina"; N = "Amina Kaci" },
  @{ U = "samir"; N = "Samir Belkacem" },
  @{ U = "ryes"; N = "Ryes Haddad" },
  @{ U = "lina"; N = "Lina Merabet" },
  @{ U = "omar"; N = "Omar Benali" }
)
$sess = @{}
foreach ($p in $people) {
  $null = Call POST "/auth/register" @{ username = $p.U; email = "$($p.U)@demo.test"; password = $pw }
  $s = New-Session
  Must (Call POST "/auth/login" @{ identifier = $p.U; password = $pw } $s) 200 "login $($p.U)"
  Must (Call PUT "/profile" @{ username = $p.U; fullName = $p.N } $s) 200 "profile $($p.U)"
  $sess[$p.U] = $s
}

$sa = New-Session
Must (Call POST "/auth/login" @{ identifier = $AdminUser; password = $AdminPass } $sa) 200 "admin login"
$sess["admin"] = $sa

$all = @("amina", "samir", "ryes", "lina", "omar", "admin")

$ideas = @(
  @{ O = "amina"; C = "EDUCATION"; Approve = $true; Pin = $true
     T = "A shared library of CSCC learning resources"
     D = "Organize the tutorials, cheat sheets and project guides that members already share in chat. Start with a small, searchable catalog and ask each contributor to explain when a resource is useful."
     V = $all
     Cm = @(@{ U = "samir"; T = "This would save everyone a lot of searching through old messages." }) },
  @{ O = "samir"; C = "COMMUNITY"; Approve = $true; Pin = $true
     T = "Campus repair cafe"
     D = "Run a monthly drop-in session where students can diagnose slow laptops, replace simple components and learn how to maintain their hardware. Start with a sign-up sheet and a short list of supported repairs."
     V = $all
     Cm = @(@{ U = "lina"; T = "Count me in as a volunteer for the first session." }) },
  @{ O = "ryes"; C = "EVENT"; Approve = $true; Pin = $false
     T = "Monthly hackathon"
     D = "A one-day hackathon every month with a small theme, short demos at the end and a lightweight vote for the best prototype."
     V = @("amina", "samir", "lina", "omar")
     Cm = @(@{ U = "amina"; T = "Great idea! A small theme each month keeps it focused." }, @{ U = "ryes"; T = "Thank you! I can draft the first schedule." }) },
  @{ O = "lina"; C = "PROJECT"; Approve = $true; Pin = $false
     T = "Open source contribution night"
     D = "Pick one beginner-friendly open source project each month and spend an evening fixing small issues together, with senior members helping first-time contributors."
     V = @("amina", "ryes", "omar")
     Cm = @() },
  @{ O = "omar"; C = "COMMUNITY"; Approve = $true; Pin = $false
     T = "Peer mentoring for first-year students"
     D = "Pair each first-year student with a senior member for one semester, with a short monthly check-in and a shared list of questions to discuss."
     V = @("samir", "lina")
     Cm = @(@{ U = "amina"; T = "I would happily mentor two students." }) },
  @{ O = "amina"; C = "EDUCATION"; Approve = $true; Pin = $false
     T = "Intro to Git and GitHub workshop"
     D = "A two-hour hands-on workshop covering commits, branches, pull requests and how to avoid the most common merge conflicts."
     V = @("ryes")
     Cm = @() },
  @{ O = "samir"; C = "PROJECT"; Approve = $true; Pin = $false
     T = "Club website redesign"
     D = "Rebuild the club website with a simple project showcase, an events calendar and a page presenting each department and its current work."
     V = @()
     Cm = @() },
  @{ O = "lina"; C = "EVENT"; Approve = $true; Pin = $false
     T = "Annual CSCC tech fair"
     D = "An open day where each team presents a project, with short talks, a demo corner and a quiz for visitors from other departments."
     V = @("amina", "samir", "ryes", "omar", "admin")
     Cm = @() },
  @{ O = "ryes"; C = "PROJECT"; Approve = $false; Pin = $false
     T = "Borrowable electronics kits"
     D = "Assemble a few kits with microcontrollers, sensors and cables that members can borrow for a week to prototype their own ideas."
     V = @()
     Cm = @() },
  @{ O = "samir"; C = "EDUCATION"; Approve = $false; Pin = $false
     T = "Linux workshop for complete beginners"
     D = "A friendly introduction to the terminal, files, permissions and installing software, with a live USB for everyone who wants to try it at home."
     V = @()
     Cm = @() }
)

Write-Host "Creating ideas, votes and comments..."
foreach ($i in $ideas) {
  $r = Call POST "/ideas" @{ title = $i.T; description = $i.D; category = $i.C } $sess[$i.O]
  Must $r 201 "create idea $($i.T)"
  $id = $r.Json.id
  if ($i.Approve) {
    Must (Call POST "/admin/ideas/$id/approve" $null $sa) 200 "approve $($i.T)"
    if ($i.Pin) { Must (Call POST "/admin/ideas/$id/pin" $null $sa) 200 "pin $($i.T)" }
    foreach ($v in $i.V) { Must (Call PUT "/ideas/$id/vote" $null $sess[$v]) 200 "vote by $v" }
    foreach ($c in $i.Cm) { Must (Call POST "/ideas/$id/comments" @{ content = $c.T } $sess[$c.U]) 201 "comment by $($c.U)" }
  }
}

$stats = Call GET "/admin/stats" $null $sa
Write-Host ""
Write-Host "Done. Pending: $($stats.Json.pendingIdeas), published: $($stats.Json.publishedIdeas), members: $($stats.Json.members), votes: $($stats.Json.totalVotes)"
Write-Host "Log in as any demo member (password Password123) or as the admin."

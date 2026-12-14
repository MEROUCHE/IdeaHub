# IdeaHub backend smoke test: calls every endpoint against a running API.
# Usage (Windows PowerShell, from the repo root):
#   powershell -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1 -Base "http://localhost:8081/api" -AdminUser admin -AdminPass "your-admin-password"
# Every run creates new users and ideas with a random suffix, so it can be repeated.

param(
  [string]$Base = "http://localhost:8081/api",
  [string]$AdminUser = "admin",
  [string]$AdminPass = "change-me-admin-password"
)

$script:pass = 0
$script:fail = 0
$sfx = Get-Random -Maximum 99999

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

function Check([string]$Name, $Actual, $Expected) {
  if ("$Actual" -eq "$Expected") {
    $script:pass++
    Write-Host "PASS  $Name" -ForegroundColor Green
  } else {
    $script:fail++
    Write-Host "FAIL  $Name (expected $Expected, got $Actual)" -ForegroundColor Red
  }
}

$pw = "Password123"
$m1 = "m1_$sfx"
$m2 = "m2_$sfx"
$s1 = New-Session
$s2 = New-Session
$sa = New-Session
$title = "Hackathon$sfx"
$idea = @{ title = $title; description = "A monthly hackathon for all club members."; category = "EVENT" }

Write-Host "`n== Health and visitor access" -ForegroundColor Cyan
Check "health" (Call GET "/actuator/health").Status 200
Check "visitor can read feed" (Call GET "/ideas").Status 200
Check "visitor cannot create idea" (Call POST "/ideas" $idea).Status 401
Check "visitor cannot read /auth/me" (Call GET "/auth/me").Status 401
Check "visitor cannot read /me/ideas" (Call GET "/me/ideas").Status 401
Check "visitor cannot use admin list" (Call GET "/admin/ideas").Status 401

Write-Host "`n== Accounts" -ForegroundColor Cyan
$r = Call POST "/auth/register" @{ username = $m1; email = "$m1@test.com"; password = $pw; role = "ADMIN" }
Check "register member1" $r.Status 201
Check "register ignores role=ADMIN" $r.Json.role "MEMBER"
Check "duplicate username rejected" (Call POST "/auth/register" @{ username = $m1; email = "other$sfx@test.com"; password = $pw }).Status 409
Check "duplicate email rejected" (Call POST "/auth/register" @{ username = "other$sfx"; email = "$m1@test.com"; password = $pw }).Status 409
Check "short password rejected" (Call POST "/auth/register" @{ username = "x$sfx"; email = "x$sfx@test.com"; password = "short" }).Status 400
Check "register member2" (Call POST "/auth/register" @{ username = $m2; email = "$m2@test.com"; password = $pw }).Status 201
Check "login wrong password" (Call POST "/auth/login" @{ identifier = $m1; password = "wrongpass1" }).Status 401
Check "login member1 by username" (Call POST "/auth/login" @{ identifier = $m1; password = $pw } $s1).Status 200
Check "login member2 by email" (Call POST "/auth/login" @{ identifier = "$m2@test.com"; password = $pw } $s2).Status 200
Check "login admin" (Call POST "/auth/login" @{ identifier = $AdminUser; password = $AdminPass } $sa).Status 200
$r = Call GET "/auth/me" $null $s1
Check "/auth/me returns the user" $r.Json.username $m1
$mid = $r.Json.id
Check "get profile" (Call GET "/profile" $null $s1).Status 200
Check "update profile" (Call PUT "/profile" @{ username = $m1; fullName = "Test User"; bio = "Hello" } $s1).Status 200
$r = Call PUT "/profile" @{ username = $m1; avatarUrl = "https://x.com/a.png" } $s1
Check "update profile ignores avatarUrl" $r.Status 200
Check "avatarUrl stays empty after ignored field" $r.Json.avatarUrl $null

Write-Host "`n== Proposing ideas" -ForegroundColor Cyan
$r = Call POST "/ideas" $idea $s1
Check "create idea" $r.Status 201
Check "new idea is PENDING" $r.Json.status "PENDING"
$id = $r.Json.id
Check "invalid idea rejected" (Call POST "/ideas" @{ title = "ab"; description = "short"; category = "EVENT" } $s1).Status 400
Check "my ideas lists it" (Call GET "/me/ideas" $null $s1).Json.totalElements 1
Check "pending hidden from visitor" (Call GET "/ideas/$id").Status 404
Check "pending hidden from feed" (Call GET "/ideas?search=$title").Json.totalElements 0
Check "owner can read pending" (Call GET "/ideas/$id" $null $s1).Status 200
Check "other member cannot edit pending idea" (Call PUT "/ideas/$id" $idea $s2).Status 404
Check "size=0 rejected" (Call GET "/ideas?size=0").Status 400
Check "unknown sort rejected" (Call GET "/ideas?sort=bogus").Status 400
Check "unknown category rejected" (Call GET "/ideas?category=BOGUS").Status 400

Write-Host "`n== Admin review" -ForegroundColor Cyan
Check "member cannot use admin list" (Call GET "/admin/ideas" $null $s2).Status 403
Check "admin sees pending list" (Call GET "/admin/ideas" $null $sa).Status 200
Check "reject without reason" (Call POST "/admin/ideas/$id/reject" @{ reason = "" } $sa).Status 400
$r = Call POST "/admin/ideas/$id/reject" @{ reason = "Needs more detail" } $sa
Check "reject with reason" $r.Status 200
Check "status REJECTED" $r.Json.status "REJECTED"
Check "author reads rejection reason" (Call GET "/me/ideas" $null $s1).Json.content[0].rejectionReason "Needs more detail"
$r = Call PUT "/ideas/$id" $idea $s1
Check "owner resubmits rejected idea" $r.Status 200
Check "resubmitted idea is PENDING" $r.Json.status "PENDING"
Check "pin pending idea rejected" (Call POST "/admin/ideas/$id/pin" $null $sa).Status 409
$r = Call POST "/admin/ideas/$id/approve" $null $sa
Check "approve" $r.Status 200
Check "status APPROVED" $r.Json.status "APPROVED"
Check "approve twice rejected" (Call POST "/admin/ideas/$id/approve" $null $sa).Status 409
Check "approve missing idea" (Call POST "/admin/ideas/999999999/approve" $null $sa).Status 404

Write-Host "`n== Public feed" -ForegroundColor Cyan
Check "approved visible to visitor" (Call GET "/ideas/$id").Status 200
Check "approved found by search" (Call GET "/ideas?search=$title").Json.totalElements 1
Check "category filter" (Call GET "/ideas?category=EVENT&search=$title").Json.totalElements 1
Check "popular sort accepted" (Call GET "/ideas?sort=popular").Status 200
$r = Call GET "/users/$mid"
Check "visitor reads public profile" $r.Status 200
Check "public profile hides email" ($r.Text -match '"email"') False
Check "public profile username" $r.Json.username $m1
Check "feed filters by authorId" (Call GET "/ideas?authorId=$mid&search=$title").Json.totalElements 1
Check "invalid authorId rejected" (Call GET "/ideas?authorId=0").Status 400
Check "non-numeric authorId rejected" (Call GET "/ideas?authorId=abc").Status 400

Write-Host "`n== Votes" -ForegroundColor Cyan
Check "vote needs login" (Call PUT "/ideas/$id/vote").Status 401
$r = Call PUT "/ideas/$id/vote" $null $s2
Check "member2 votes" $r.Status 200
Check "vote count is 1" $r.Json.voteCount 1
Check "hasVoted true" $r.Json.hasVoted True
Check "duplicate vote stays 1" (Call PUT "/ideas/$id/vote" $null $s2).Json.voteCount 1
Check "author votes own idea" (Call PUT "/ideas/$id/vote" $null $s1).Json.voteCount 2
Check "withdraw vote" (Call DELETE "/ideas/$id/vote" $null $s1).Json.voteCount 1
Check "withdraw again is idempotent" (Call DELETE "/ideas/$id/vote" $null $s1).Status 200
Check "hasVoted for voter" (Call GET "/ideas/$id" $null $s2).Json.hasVoted True
Check "hasVoted false for visitor" (Call GET "/ideas/$id").Json.hasVoted False

Write-Host "`n== Comments" -ForegroundColor Cyan
Check "comments are public" (Call GET "/ideas/$id/comments").Status 200
Check "comment needs login" (Call POST "/ideas/$id/comments" @{ content = "Hi" }).Status 401
Check "blank comment rejected" (Call POST "/ideas/$id/comments" @{ content = "   " } $s2).Status 400
$r = Call POST "/ideas/$id/comments" @{ content = "Great idea!" } $s2
Check "post comment" $r.Status 201
$cid = $r.Json.id
Check "comment is listed" (Call GET "/ideas/$id/comments").Json.totalElements 1
Check "commentCount on idea" (Call GET "/ideas/$id").Json.commentCount 1
Check "owner edits comment" (Call PUT "/comments/$cid" @{ content = "Great idea, really!" } $s2).Status 200
Check "other member cannot edit comment" (Call PUT "/comments/$cid" @{ content = "hack" } $s1).Status 403
Check "admin cannot edit others' comment" (Call PUT "/comments/$cid" @{ content = "hack" } $sa).Status 403
Check "other member cannot delete comment" (Call DELETE "/comments/$cid" $null $s1).Status 403
Check "admin comments list" (Call GET "/admin/comments" $null $sa).Status 200
Check "member cannot list admin comments" (Call GET "/admin/comments" $null $s2).Status 403

Write-Host "`n== Pinning and editing published ideas" -ForegroundColor Cyan
Check "member cannot pin" (Call POST "/admin/ideas/$id/pin" $null $s2).Status 403
$r = Call POST "/admin/ideas/$id/pin" $null $sa
Check "pin" $r.Status 200
Check "isFeatured true" $r.Json.isFeatured True
Check "pin again is idempotent" (Call POST "/admin/ideas/$id/pin" $null $sa).Status 200
Check "featured idea is first in feed" (Call GET "/ideas").Json.content[0].isFeatured True
Check "unpin" (Call POST "/admin/ideas/$id/unpin" $null $sa).Json.isFeatured False
$r = Call PUT "/ideas/$id" $idea $s1
Check "owner edits approved idea" $r.Status 200
Check "edited idea returns to PENDING" $r.Json.status "PENDING"
Check "edited idea leaves the feed" (Call GET "/ideas?search=$title").Json.totalElements 0
Check "admin approves again" (Call POST "/admin/ideas/$id/approve" $null $sa).Status 200

Write-Host "`n== Archiving" -ForegroundColor Cyan
$r = Call POST "/admin/ideas/$id/archive" $null $sa
Check "archive" $r.Status 200
Check "status ARCHIVED" $r.Json.status "ARCHIVED"
Check "archived idea leaves the feed" (Call GET "/ideas?search=$title").Json.totalElements 0
Check "vote on archived idea blocked" (Call PUT "/ideas/$id/vote" $null $s1).Status 409
Check "comment on archived idea blocked" (Call POST "/ideas/$id/comments" @{ content = "late" } $s1).Status 409
Check "comment owner can still edit" (Call PUT "/comments/$cid" @{ content = "Still editable" } $s2).Status 200
Check "admin deletes comment" (Call DELETE "/comments/$cid" $null $sa).Status 204
Check "edit archived idea blocked" (Call PUT "/ideas/$id" $idea $s1).Status 409
Check "delete archived idea blocked" (Call DELETE "/ideas/$id" $null $s1).Status 409

Write-Host "`n== Withdrawing and logout" -ForegroundColor Cyan
$r = Call POST "/ideas" @{ title = "Podcast$sfx"; description = "A tech podcast by the club."; category = "PROJECT" } $s1
$id2 = $r.Json.id
Check "withdraw pending idea" (Call DELETE "/ideas/$id2" $null $s1).Status 204
Check "withdrawn idea is gone" (Call GET "/ideas/$id2" $null $s1).Status 404
Check "logout" (Call POST "/auth/logout" $null $s1).Status 204
Check "session ends after logout" (Call GET "/auth/me" $null $s1).Status 401

Write-Host ""
Write-Host "Passed: $($script:pass)   Failed: $($script:fail)"
if ($script:fail -gt 0) { exit 1 }

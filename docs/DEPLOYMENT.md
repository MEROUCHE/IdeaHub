# IdeaHub Production Deployment Guide

This guide takes you from a blank Ubuntu server to IdeaHub running at your own
domain over HTTPS. It uses Docker Compose with the production stack
(`compose.prod.yaml`) and Caddy as the only internet-facing service. You do not
need to know Docker or Caddy in advance; copy the commands in order and replace
the placeholders (anything in `<...>` or shown as `example.com`).

The production stack has four services on a private Docker network:

| Service    | Purpose                                   | Published on the host |
| ---------- | ----------------------------------------- | --------------------- |
| `caddy`    | HTTPS termination, automatic certificates | 80/tcp, 443/tcp, 443/udp |
| `frontend` | nginx serving the built React app and proxying `/api` | no |
| `backend`  | Spring Boot API (`prod` profile) on 8080  | no |
| `db`       | PostgreSQL 16 with the data volume        | no |

Only Caddy publishes ports. The database, backend and frontend are reachable
only from inside the Docker network, and backups live in `./backups` on the
server.

---

## 1. What you need

- A Linux VPS or cloud instance running **Ubuntu 24.04 LTS** (or the current
  Ubuntu LTS) with at least 1 vCPU, 2 GB RAM and 25 GB of disk.
- Root or sudo access to the server (over SSH).
- A **domain name** you control (for example `ideas.example.com`), where you
  can add DNS records.
- A way to log in to the server with an SSH key. This guide shows how to move
  from a password login to keys-only.
- Optionally, a private Git repository or a way to copy the code to the server
  (section 5).

We assume the server's public IP is `<SERVER_IP>` and your domain is
`ideas.example.com`. Replace both with your real values.

---

## 2. Prepare Ubuntu

### 2.1 Create a non-root sudo user

Log in as root (or the user your provider created) and make a personal user:

```bash
adduser deploy
usermod -aG sudo deploy
```

Copy your SSH key to that user so you can log in as `deploy` without a
password:

```bash
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
```

Open a **second terminal** and verify `ssh deploy@<SERVER_IP>` works before
closing your current session.

### 2.2 Restrict SSH to keys

On the server, edit `/etc/ssh/sshd_config` (use `sudo nano` or `sudo vim`):

```text
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
```

Check the configuration and reload SSH:

```bash
sudo sshd -t
sudo systemctl reload ssh
```

Keep your working SSH session open until you have confirmed a new key-only
login succeeds. Do not disable key auth or lock yourself out.

### 2.3 Firewall with ufw

Allow only SSH, HTTP and HTTPS from the internet:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
sudo ufw status verbose
```

> **Important: Docker bypasses ufw.** When a container publishes a port,
> Docker writes its own forwarding rules that ufw does not filter. That is why
> `compose.prod.yaml` publishes ports only on `caddy` and never on `db`,
> `backend` or `frontend`. **Never add `ports:` to those services** or run
> other containers with published ports unless you also protect them with
> Docker's firewall settings or bind them to `127.0.0.1`. If you later install
> Docker, check `docker ps` / `docker compose ps` and confirm only ports 80 and
> 443 are published.

### 2.4 Install Docker

Install Docker Engine with the Compose plugin using Docker's official apt
repository:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

Let the `deploy` user run Docker without `sudo`, then log out and back in:

```bash
sudo usermod -aG docker deploy
```

Verify (as `deploy`): `docker compose version` and `docker run --rm hello-world`.

Keep the server updated with security patches:

```bash
sudo apt-get install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

---

## 3. Point your domain at the server

Before starting IdeaHub for the first time, add a DNS **A record** for your
domain that points at `<SERVER_IP>`:

| Type | Name              | Value          |
| ---- | ----------------- | -------------- |
| A    | `ideas.example.com` | `<SERVER_IP>` |

If your server has an IPv6 address and you add an `AAAA` record, it must also
point at the server; otherwise Caddy's certificate check can fail. Do not
create an `AAAA` record if you are not sure IPv6 works.

Wait until the name resolves from the server and from your computer:

```bash
dig +short ideas.example.com
# should print <SERVER_IP>
```

Caddy obtains a Let's Encrypt certificate only after DNS is correct and ports
80/443 are reachable, so do this before the first start in section 6.

---

## 4. Get the code onto the server

Log in as `deploy`. Put the repository in `/opt/ideahub` or your home
directory; the examples use `~/ideahub`.

### Option A: Public repository

```bash
cd ~
git clone https://github.com/<your-org>/ideahub.git
cd ideahub
```

### Option B: Private repository over HTTPS

Use a personal access token (or a fine-grained token with read-only access)
when Git asks for a password — never type your account password into the
remote URL in a file that might be copied. GitHub, GitLab and similar hosts
can store the credential for you with `git credential approve` or a helper.
For example, caching the token on the server:

```bash
cd ~
git clone https://github.com/<your-org>/ideahub.git
cd ideahub
# Enter username and token when prompted; git can remember it with:
git config --global credential.helper store
```

### Option C: Private repository over SSH (deploy key)

Generate a key **on the server** and add the public half as a read-only deploy
key in your Git host's repository settings:

```bash
ssh-keygen -t ed25519 -C "ideahub-deploy" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub
```

Accept the host key once (for GitHub):

```bash
ssh -T git@github.com
cd ~
git clone git@github.com:<your-org>/ideahub.git
```

Never commit the private key; it stays in `~/.ssh/`.

---

## 5. Create the production `.env`

All secrets live in `.env` in the repository root. It is git-ignored and must
never be committed or shared. Copy the template and restrict its permissions:

```bash
cd ~/ideahub
cp .env.example .env
chmod 600 .env
```

Generate strong secrets and open the file:

```bash
openssl rand -base64 48
nano .env
```

Run the `openssl` command once for each secret you need (database password,
`JWT_SECRET`, admin password) and paste the results. A complete production
`.env` looks like this (with real random values, not the placeholders):

```dotenv
DB_NAME=ideahub
DB_USER=ideahub
DB_PASSWORD=<output of openssl rand -base64 48>
JWT_SECRET=<a different output of openssl rand -base64 48>
JWT_EXPIRATION_MINUTES=1440
ADMIN_USERNAME=admin
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<a different output of openssl rand -base64 48>

DOMAIN=ideas.example.com
ACME_EMAIL=you@example.com
TRUST_PROXY=true
HTTP_PORT=80
HTTPS_PORT=443
COOKIE_SECURE=true
```

Notes:

- `DOMAIN` is the bare hostname only (no `https://`).
- `JWT_SECRET` must be at least 32 characters and must not contain any
  placeholder text from `.env.example`. The backend refuses to start in the
  `prod` profile otherwise.
- `ADMIN_PASSWORD` must be at least 12 characters and not a placeholder; it is
  checked when no admin exists yet (first start). Keep it in a password
  manager, or change it after first login (see section 8).
- `TRUST_PROXY=true` tells the backend to read the client IP from the first
  `X-Forwarded-For` entry set by Caddy/nginx. This is safe only because the
  backend has no published port; never set it to `true` if clients can reach
  the backend directly.
- `COOKIE_SECURE=true` marks the login cookie `Secure`, so browsers send it
  only over HTTPS. Keep it `true` in production.
- Keep `HTTP_PORT=80` and `HTTPS_PORT=443` unless something else already uses
  those ports on the host.

---

## 6. First start and verification

From `~/ideahub`:

```bash
docker compose -f compose.prod.yaml up -d --build
```

The first build takes a few minutes. Watch progress with:

```bash
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs -f caddy
```

Wait until `backend` shows `healthy` and Caddy has obtained its certificate.
If the backend restarts with a message about `JWT_SECRET` or
`ADMIN_PASSWORD`, fix `.env` and run the `up` command again.

Verify from your computer (or from the server):

```bash
curl -fsS https://ideas.example.com/api/actuator/health
# {"status":"UP"}

curl -I https://ideas.example.com/api/swagger-ui.html
# HTTP/2 404  (API docs are disabled in production)

curl -I https://ideas.example.com/api/v3/api-docs
# HTTP/2 404
```

Then open `https://ideas.example.com` in a browser, log in with the admin
username and password from `.env`, and confirm the padlock icon is shown. The
admin account is created automatically on the first start when the database
has no admin yet.

Check that the internal services are not reachable from the internet:

```bash
# From your computer: these should fail or time out.
curl -m 5 http://<SERVER_IP>:8080/api/actuator/health
curl -m 5 http://<SERVER_IP>:5433
```

Running `docker compose -f compose.prod.yaml ps` on the server should list
published ports only for `caddy` (`0.0.0.0:80->80/tcp`,
`0.0.0.0:443->443/tcp`, `443/udp`).

---

## 7. Admin account: seeding, promoting, resetting

### First start (normal way)

On the first start, when the `users` table has no `ADMIN` row,
`AdminSeeder` creates one from `ADMIN_USERNAME`, `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in `.env`. All three are required the first time. On later
starts the existing admin is kept and `ADMIN_*` changes are ignored.

### Promote an existing member to admin

Members who joined through `/join` have the role `MEMBER`. To make one an
admin, open `psql` in the database container and update the role:

```bash
cd ~/ideahub
docker compose -f compose.prod.yaml exec db \
  sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Inside `psql`:

```sql
UPDATE users SET role = 'ADMIN' WHERE lower(username) = lower('alice');
\q
```

The change takes effect the next time that user logs in (or immediately for
existing sessions, since roles are loaded from the database).

### Reset an admin password

There is no password-reset email in IdeaHub. To set a new password directly,
generate a BCrypt hash and store it in `users.password_hash`:

```bash
docker run --rm httpd:2.4-alpine \
  htpasswd -bnBC 12 "" 'new-strong-password' | tr -d ':\n'
# prints something like $2y$12$...
```

Open `psql` as above and run (single quotes around the hash):

```sql
UPDATE users
SET password_hash = '$2y$12$...paste the full hash here...'
WHERE lower(username) = lower('admin');
\q
```

Log in with the new password and keep it in your password manager. If you
prefer to re-seed from `.env`, you must first make sure no `ADMIN` row exists
(delete it or demote it) and then restart the backend; deleting an admin also
deletes their ideas and comments, so the SQL update above is safer.

---

## 8. Updating IdeaHub

Once a new version is pushed to your repository's main branch, update the
server with the deploy script. Run as `deploy` from the repository root (or
call it by path from anywhere):

```bash
cd ~/ideahub
./scripts/deploy.sh
```

`deploy.sh`:

1. runs `git pull --ff-only` (it stops if local changes or diverged history
   would be overwritten or merged),
2. backs up the database and avatars into `./backups`,
3. rebuilds and starts the production stack,
4. waits up to 120 seconds for the backend healthcheck,
5. prints container status and removes dangling Docker images.

If the backend does not become healthy in time, the script prints the last 50
backend log lines and exits non-zero. Always fix the problem before deploying
again; the backup taken in step 2 is your safety net.

Before a bigger deploy, tag the current working release so you can return to
it:

```bash
git tag -a v1.0.0 -m "IdeaHub 1.0.0"
git push origin v1.0.0
```

---

## 9. Rollback

If a new version is broken:

### Code-only rollback (no database migration in the bad release)

```bash
cd ~/ideahub
git fetch --tags
git checkout v1.0.0        # the tag of the last good release
docker compose -f compose.prod.yaml up -d --build
```

Check `https://ideas.example.com/api/actuator/health` and the site again.
Later, to return to the main branch: `git checkout main`.

### Rollback when the bad release ran a database migration

Flyway migrations cannot be undone by Git. Switching the code back while
leaving the new schema in place may make the old backend fail validation, or
leave columns/tables inconsistent. In that case also restore the database
backup (and avatars) taken by `deploy.sh` before that release:

```bash
ls -lh backups/     # find the db-...sql.gz and avatars-...tar.gz from before the deploy
./scripts/restore.sh backups/db-<timestamp>.sql.gz backups/avatars-<timestamp>.tar.gz
```

See the next section for what `restore.sh` does. After restoring, check out the
last good tag and start the stack again.

---

## 10. Backups

`scripts/backup.sh` creates two timestamped files in `./backups`:

- `db-<UTC timestamp>.sql.gz` — a compressed `pg_dump` of the database,
- `avatars-<UTC timestamp>.tar.gz` — a compressed archive of the `avatar_data`
  volume (profile photos).

It keeps the newest 14 files of each kind, prints their sizes, and exits
non-zero on any failure. It finds the real Docker volume name from the Compose
project label instead of assuming a fixed name.

### Daily automatic backup

Edit the `deploy` user's crontab:

```bash
crontab -e
```

Add a line (use the actual path to your checkout) to run every night at 03:00
server time:

```cron
0 3 * * * cd /home/deploy/ideahub && ./scripts/backup.sh >> /home/deploy/ideahub-backup.log 2>&1
```

You can also run a backup by hand at any time:

```bash
cd ~/ideahub
./scripts/backup.sh
```

### Copy backups off the server

A backup stored only on the same server is lost if the server is lost. Copy
`./backups` to another machine regularly, for example with `rsync` or `scp`:

```bash
rsync -av --delete ~/ideahub/backups/ backup-user@backup-host:/srv/ideahub-backups/
```

Put that command in the same crontab (for example 30 minutes after the backup)
and use SSH keys for the backup host. Test a restore from the off-server copy
at least once.

### Restoring a backup

`scripts/restore.sh` takes the two files from the same backup run, asks you to
type `RESTORE` to confirm, stops the backend, drops and recreates the public
schema, loads the database dump, replaces the avatar volume contents, and
starts the backend:

```bash
cd ~/ideahub
./scripts/restore.sh backups/db-20260101-030000.sql.gz backups/avatars-20260101-030000.tar.gz
```

Wait for the backend to become healthy (`docker compose -f compose.prod.yaml ps`)
and check the site. Restoring replaces current data — always take a fresh
backup before a restore if the current state might be needed later.

---

## 11. Monitoring

### Uptime monitor

Point any external uptime monitor (UptimeRobot, Better Stack, Healthchecks,
etc.) at:

```text
https://ideas.example.com/api/actuator/health
```

It returns HTTP 200 with `{"status":"UP"}` when the backend and database are
healthy, and no internal details are exposed. Configure alerts by email or
chat. Do not monitor the Swagger UI — it is disabled in production.

### Viewing logs

Container logs are JSON files capped at 10 MB × 3 files per service (set in
`compose.prod.yaml`):

```bash
cd ~/ideahub
docker compose -f compose.prod.yaml logs -f --tail 100 backend
docker compose -f compose.prod.yaml logs -f --tail 100 caddy
docker compose -f compose.prod.yaml logs --tail 100 frontend
docker compose -f compose.prod.yaml logs --tail 100 db
```

Backend logs are at INFO level and do not include passwords, tokens or
personal data.

### Disk and memory checks

```bash
df -h                         # disk space on the host
free -h                       # memory
docker system df              # space used by images, containers and volumes
docker stats --no-stream      # CPU/memory per container
docker image prune -f         # remove dangling images (deploy.sh does this too)
```

Backups older than the newest 14 are removed automatically, but keep an eye
on `df -h` because Docker build cache and images can grow over time
(`docker system prune` removes unused build cache; read its warning first).

---

## 12. Security checklist

Before and after going live, confirm:

- [ ] Only ports 22/tcp, 80/tcp, 443/tcp and 443/udp are open in `ufw`, and
      only Caddy publishes ports in `compose.prod.yaml`.
- [ ] Root SSH login is disabled and SSH passwords are disabled; only SSH keys
      work.
- [ ] `deploy` is a non-root user with sudo; the git private key and `.env`
      are readable only by `deploy` (`chmod 600 .env`).
- [ ] `.env` contains fresh random secrets (from `openssl rand -base64 48`),
      never the `.env.example` placeholders, and is **not** committed
      (`git status` shows no `.env`).
- [ ] `JWT_SECRET` is at least 32 characters; `ADMIN_PASSWORD` is at least 12
      characters and is stored in a password manager.
- [ ] `DOMAIN` is the real HTTPS hostname, `TRUST_PROXY=true`,
      `COOKIE_SECURE=true`, and HTTPS works with a valid certificate.
- [ ] `https://DOMAIN/api/actuator/health` returns `{"status":"UP"}` and
      `/api/swagger-ui.html` and `/api/v3/api-docs` return 404.
- [ ] Login and register rate limits are active (a sixth failed login returns
      HTTP 429 with a `Retry-After` header).
- [ ] Six wrong logins return 429, and a correct login still works and clears
      the failure counter; registration is limited per IP.
- [ ] Daily backups run from cron, copies leave the server, and a test restore
      has been completed.
- [ ] Uptime monitoring is configured and alerts reach you.
- [ ] Ubuntu security updates run automatically.
- [ ] After any dependency or code change, run the local rehearsal or smoke
      test before deploying.

---

## 13. Troubleshooting

### Caddy has not issued a certificate

Check Caddy's logs:

```bash
docker compose -f compose.prod.yaml logs --tail 100 caddy
```

Common causes:

- **DNS is wrong or not propagated yet.** `dig +short ideas.example.com` must
  return `<SERVER_IP>` before the first start. If you change DNS later, restart
  Caddy (`docker compose -f compose.prod.yaml restart caddy`).
- **`DOMAIN` in `.env` is still the placeholder or includes `https://`.** It
  must be just the hostname, e.g. `ideas.example.com`.
- **Ports 80/443 are blocked** by the cloud provider's firewall/security
  group, or by another web server (Apache/nginx) running on the host. Allow
  them in both `ufw` and the provider panel; stop any other service on those
  ports.
- **Let's Encrypt rate limit** after repeated failures — wait and check the
  Caddy log message. Running `docker compose -f compose.prod.yaml up -d` again
  after DNS/firewall fixes retries automatically.

### Site shows 502 Bad Gateway

Caddy is up but cannot get a response from the frontend, or nginx cannot reach
the backend. Check in order:

```bash
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs --tail 100 backend
docker compose -f compose.prod.yaml logs --tail 100 frontend
```

- `backend` restarting or unhealthy: usually the app refused to start. Read
  the log line beginning `Refusing to start with the prod profile` (bad
  `JWT_SECRET`, short/placeholder `ADMIN_PASSWORD` when seeding, or a database
  connection problem such as a password mismatch after changing
  `DB_PASSWORD` in `.env`). Fix `.env` or the database credentials, then
  `docker compose -f compose.prod.yaml up -d`.
- `db` not healthy: check `docker compose -f compose.prod.yaml logs --tail 100 db`.
- `frontend` not running: check its logs; nginx needs the `backend` container
  to exist on the Docker network.

### Login succeeds but the cookie is not kept / you are logged out immediately

- Make sure you open the site at `https://ideas.example.com` (not the bare IP,
  not plain `http://`). With `COOKIE_SECURE=true` browsers drop the cookie over
  HTTP.
- Check the browser's developer tools: the `Set-Cookie` response from
  `POST /api/auth/login` must have `Secure`, `HttpOnly`, `SameSite=Lax`.
- If you changed `DOMAIN` or are testing on localhost over HTTP, set
  `COOKIE_SECURE=false` **only** for that local rehearsal and restart the
  backend; production must use `true`.
- Time skew on the server can expire tokens early; ensure NTP is running
  (`timedatectl`).

### Port 80 or 443 is already in use

`docker compose -f compose.prod.yaml up -d` fails with a bind error such as
`address already in use`. Find what is listening:

```bash
sudo ss -tlnp | grep -E ':(80|443)'
```

Stop the conflicting service (for example `sudo systemctl stop apache2` or
`sudo systemctl disable --now nginx`), or change `HTTP_PORT` / `HTTPS_PORT` in
`.env`. If you change `HTTPS_PORT` away from 443, you must also make the
`-Server` / redirect and your DNS/URLs work with the port, which is usually
undesirable; prefer freeing ports 80 and 443 for Caddy.

### Rate limiting is blocking you during testing

The in-memory limiter blocks 5 failed logins per IP + username in 15 minutes,
30 login requests per IP in 15 minutes and 5 registrations per IP per hour.
Wait for the window to pass, use a different identifier/source IP, or restart
the backend container (`docker compose -f compose.prod.yaml restart backend`),
which clears the counters. Check that `TRUST_PROXY=true` in production;
otherwise every request appears to come from the proxy container's IP and
limits are shared by all users.

### Restoring after a failed deploy

If `deploy.sh` exits non-zero, fix the error shown at the end of the output,
or restore the backup it just took (section 9) and roll back the code.

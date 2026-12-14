# 08: Network, firewall and edge

What is reachable from where. Anything not listed is denied. **Today:** local only; Compose
publishes `3000` (app) and `5433` (database) on all interfaces of the developer's machine (T10).

## 1. Exposure

| | Public online | Today (dev) |
|---|---|---|
| Edge (reverse proxy) `:443` | ✓ the only public port | — |
| Edge `:80` | ✓ redirect to 443 only | — |
| `api` `:3000` | ✘ edge only | `0.0.0.0:3000`; target `127.0.0.1:3000` (Q9) |
| `db` `:5432` | ✘ never | `0.0.0.0:5433`; target `127.0.0.1:5433` or not published (Q9) |
| SSH `:22` | ✘ known addresses / VPN only | — |

## 2. Edge rules

| Route group | Rate limit per IP | Notes |
|---|---|---|
| `POST /api/auth/login` (and future 2FA, reset) | 10 / minute | In addition to the API's own limit (doc 03 §5) |
| Everything else under `/api` | 600 / 5 minutes | A class marks books in bursts; don't block the teacher |
| Static files | no limit | Cached |

- **Body size:** 2 MB, the same as the API.
- **Blocked paths:** `/.env`, `/.git`, `/node_modules`, `/swagger`, `/metrics`, anything starting with `/.` except `/.well-known/`. (`express.static` serves only `web/`, so these return 404 today; the edge blocks them anyway.)
- **Origin lock:** only the edge reaches `api`.
- **Timeouts:** header and body timeouts (slow clients); 30 s upstream.
- **WAF:** the provider's managed rules if available; not required for one school.
- **No version strings** in `Server` headers.

## 3. Allowed flows (everything else denied)

| From | To | Port | Purpose |
|---|---|---|---|
| Internet | edge | 443, 80 | App traffic; 80 only redirects |
| edge | api | 3000 | App traffic (same host or private network) |
| api | db | 5432 | Queries (Compose network; TLS if on another host) |
| Maintainer | host | 22 | Administration, keys only |
| host | backup storage | 443 | Encrypted backups (doc 07 §4) |
| host | package and image registries, OS updates, NTP, DNS | 443, 123, 53 | Updates |

## 4. Client IP

- The API uses `req.ip` for the login limit. Behind the edge, set Express `trust proxy` to **exactly 1** (or the edge's address), so `X-Forwarded-For` is read only from the edge.
- Never `trust proxy: true`: then any client can fake its IP and escape the limit.
- Not set today, which is right while there is no proxy.

## 5. Outbound (egress)

- `api`: **no** outbound connections except `db`. If a provider is added (doc 05), allow-list only its host.
- `db`: no outbound connections.
- No fixed outbound IP needed (no partners).

## 6. Firewall rules

| Direction | Allow | Default |
|---|---|---|
| Inbound | 443/tcp, 80/tcp from anywhere; 22/tcp from the maintainer's addresses | deny |
| Outbound | DNS, NTP, updates, backup storage | deny where the host supports it |

**Docker bypasses UFW:** published container ports are opened in `iptables` by Docker, so a UFW
"deny" doesn't hide them. Publish nothing except through the edge, or bind to `127.0.0.1`. After
every change, test from outside (`nmap -Pn <host>`).

## 7. TLS

- 1.2 and 1.3 only; Mozilla "intermediate" ciphers.
- Certificates auto-renewed (Let's Encrypt); alert 14 days before expiry.
- HSTS `max-age=31536000` once HTTPS works (start short); no `preload` without a decision.
- With HTTPS: `COOKIE_SECURE=true` and the `__Host-` cookie name (doc 02 §6).

## 8. DNS and email domain

- **CAA** record naming the certificate authority.
- No email is sent today. Before the first email (doc 05 §6): **SPF**, **DKIM**, **DMARC `p=reject`**.
- If the domain sends no email at all, publish `v=spf1 -all` and DMARC `p=reject` so nobody can send in its name.

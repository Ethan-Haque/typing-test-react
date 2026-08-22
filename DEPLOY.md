# Deploying the frontend on Coolify

The frontend and the API (`words-api`) are deployed as two Coolify
applications:

| Service             | Domain                           |
| ------------------- | -------------------------------- |
| `typing-test-react` | `https://type.ethanhaque.ca`     |
| `words-api`         | `https://type-api.ethanhaque.ca` |

Deploy the API first — this build bakes its URL in.

## Coolify setup

1. **New Application** → this Git repository, branch `main`.
2. **Build Pack**: Dockerfile (the `Dockerfile` at the repo root).
3. **Environment variables** — both must be marked as **Build Variables**. Vite
   inlines every `VITE_*` value into the JS bundle during `npm run build`; at
   runtime they do nothing.

   | Variable            | Value                                                |
   | ------------------- | ---------------------------------------------------- |
   | `VITE_API_ENDPOINT` | `https://type-api.ethanhaque.ca` (no trailing slash) |
   | `VITE_WORD_API_KEY` | must match the API's `API_KEY`                       |

4. **Port**: `80` (nginx).
5. **Domain**: `https://type.ethanhaque.ca`.

## After deploying

- Set the API's `REACT_APP_URL` to this app's exact origin
  (`https://type.ethanhaque.ca`) or the browser blocks every request on CORS.
- Both sides must be HTTPS. The session cookie is `SameSite=None; Secure`, which
  browsers refuse to store over plain HTTP, so login appears to succeed and then
  every following request comes back 403.
- Changing either build variable requires a **rebuild**, not a restart.

## Notes

- `VITE_WORD_API_KEY` ships inside the public JS bundle — anyone can read it out
  of the served assets. It is a gate against drive-by traffic hitting the API,
  not a secret. Do not reuse a password as the value.
- `nginx.conf` serves the SPA with a `try_files` fallback so a refresh on any
  route returns the bundle instead of a 404, caches `/assets/` for a year (Vite
  filenames are content-hashed), and marks `index.html` no-cache so a redeploy
  does not leave browsers requesting stale asset hashes.
- Vite does not emit source maps unless asked, so the production image ships
  without them.
- The build runs `tsc -b` before `vite build`: a type error fails the image
  rather than shipping.

## Local development

```sh
cp .env.example .env    # VITE_API_ENDPOINT + VITE_WORD_API_KEY
npm install
npm run dev             # http://localhost:5173
```

Checks, all of which must pass before a deploy:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

To check the production image before pushing:

```sh
docker build --build-arg VITE_API_ENDPOINT=http://localhost:3000 \
             --build-arg VITE_WORD_API_KEY=dev-key -t typing-test .
docker run --rm -p 8080:80 typing-test
```

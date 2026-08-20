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
3. **Environment variables** — both must be marked as **Build Variables**. Create
   React App inlines every `REACT_APP_*` value into the JS bundle during
   `npm run build`; at runtime they do nothing.

   | Variable                  | Value                                      |
   | ------------------------- | ------------------------------------------ |
   | `REACT_APP_API_ENDPOINT`  | `https://type-api.ethanhaque.ca` (no trailing slash) |
   | `REACT_APP_WORD_API_KEY`  | must match the API's `API_KEY`             |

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

- `REACT_APP_WORD_API_KEY` ships inside the public JS bundle — anyone can read it
  out of the served assets. It is a gate against drive-by traffic hitting the
  API, not a secret. Do not reuse a password as the value.
- `nginx.conf` serves the SPA with a `try_files` fallback so a refresh on any
  route returns the bundle instead of a 404, caches `/static/` for a year (CRA
  filenames are content-hashed), and marks `index.html` no-cache so a redeploy
  does not leave browsers requesting stale asset hashes.
- Source maps are disabled in the image (`GENERATE_SOURCEMAP=false`) to keep the
  build smaller and the source off the public site.

## Local development

```sh
cp .env.example .env    # REACT_APP_API_ENDPOINT + REACT_APP_WORD_API_KEY
npm install
npm start               # http://localhost:3000
```

To check the production image before pushing:

```sh
docker build --build-arg REACT_APP_API_ENDPOINT=http://localhost:3000 \
             --build-arg REACT_APP_WORD_API_KEY=dev-key -t typing-test .
docker run --rm -p 8080:80 typing-test
```

# Contributing to tpt-jury-portal-nz

Thank you for your interest in contributing. This is an open-source civic technology project for New Zealand jury management.

## Before You Start

- Open an issue before starting significant work so we can discuss the approach.
- All contributions must be licensed under the existing [MIT License](LICENSE).
- This system handles sensitive personal data and interfaces with government identity infrastructure (RealMe). Security and privacy considerations are paramount.

## Development Setup

See [README.md](README.md) for full setup instructions. Quick summary:

```bash
# Clone and set up environment
cp .env.example .env
# Edit .env with your local values

# Start the stack
make dev          # docker compose up -d

# Or run services individually
go run ./cmd/server
cd web && pnpm install && pnpm dev
```

## Running Tests

```bash
# Go tests
make test

# Go tests with race detector
make test-race

# Frontend tests
cd web && pnpm test
```

## Code Style

- **Go**: run `go vet ./...` and `golangci-lint run ./...` before submitting. Install lint tools with `make tools`.
- **TypeScript/React**: run `pnpm typecheck` and `pnpm lint` from the `web/` directory.
- No external formatting tools are enforced beyond standard `gofmt` and the project's ESLint config.

## Pull Request Guidelines

1. Keep PRs focused — one feature or fix per PR.
2. Include tests for new behaviour.
3. Update relevant documentation (README, API docs in comments).
4. All CI checks must pass before merge.
5. Describe *why* the change is needed, not just what changed.

## Security

If you discover a security vulnerability, please **do not** open a public issue. See [SECURITY.md](SECURITY.md) for the responsible disclosure process.

## Conduct

Be respectful. This project follows the [Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/version/2/1/code_of_conduct/).

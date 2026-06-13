FROM golang:1.23-alpine AS builder

RUN apk add --no-cache git ca-certificates

WORKDIR /src

# Copy workspace file and all module manifests first to cache dependency downloads
COPY go.work go.work.sum* ./
COPY go.mod go.sum ./
COPY packages/realme-go/go.mod packages/realme-go/go.sum ./packages/realme-go/

RUN go work sync && go mod download

# Copy the full source (workspace modules included)
COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -o /app/server ./cmd/server

FROM alpine:3.19

RUN apk add --no-cache ca-certificates tzdata

COPY --from=builder /app/server /server

EXPOSE 8080

ENTRYPOINT ["/server"]
